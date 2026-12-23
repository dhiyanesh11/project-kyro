import type { FastifyReply, FastifyRequest } from 'fastify';
import type { AppContext } from '../../context.js';
import { AppError } from '../../lib/errors.js';
import type { ShipService } from './service.js';

const MAX_TOTAL = 2_000;
/** Phones on one mobile network often share an address, so this only stops a single script. */
const MAX_PER_IP = 60;
/** A client this far behind has gone away or cannot keep up: let it reconnect. */
const MAX_BUFFERED = 64 * 1024;
const HEARTBEAT_MS = 25_000; // under Cloudflare's 100 s idle cut-off
const BROADCAST_THROTTLE_MS = 1_000;

interface Client {
  reply: FastifyReply;
  ip: string;
}

/** Server-sent events hub for live ship status, with connection caps per IP and overall. */
export class ShipStream {
  private readonly clients = new Set<Client>();
  private readonly perIp = new Map<string, number>();
  private pending: NodeJS.Timeout | undefined;
  private readonly heartbeat: NodeJS.Timeout;

  constructor(ctx: AppContext, private readonly ship: ShipService) {
    ctx.events.on('changed', () => this.schedule());
    this.heartbeat = setInterval(() => this.write(': ping\n\n'), HEARTBEAT_MS);
    this.heartbeat.unref();
  }

  get size(): number {
    return this.clients.size;
  }

  open(req: FastifyRequest, reply: FastifyReply, ip: string): void {
    if (this.clients.size >= MAX_TOTAL) throw new AppError(503, 'busy', 'Live view is full. Try again soon.', undefined, 30);
    const count = this.perIp.get(ip) ?? 0;
    if (count >= MAX_PER_IP) throw new AppError(429, 'rate_limited', 'Too many live connections.', undefined, 30);

    reply.hijack();
    reply.raw.writeHead(200, {
      ...(reply.getHeaders() as Record<string, string>),
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
    });
    reply.raw.write(`retry: 5000\nevent: status\ndata: ${JSON.stringify(this.ship.getStatus())}\n\n`);

    const client: Client = { reply, ip };
    this.clients.add(client);
    this.perIp.set(ip, count + 1);
    req.raw.on('close', () => {
      this.clients.delete(client);
      const left = (this.perIp.get(ip) ?? 1) - 1;
      if (left > 0) this.perIp.set(ip, left);
      else this.perIp.delete(ip);
    });
  }

  private schedule(): void {
    this.pending ??= setTimeout(() => {
      this.pending = undefined;
      this.write(`event: status\ndata: ${JSON.stringify(this.ship.getStatus())}\n\n`);
    }, BROADCAST_THROTTLE_MS);
  }

  private write(chunk: string): void {
    for (const c of this.clients) {
      if (c.reply.raw.writableLength > MAX_BUFFERED) c.reply.raw.destroy();
      else c.reply.raw.write(chunk);
    }
  }

  close(): void {
    clearInterval(this.heartbeat);
    clearTimeout(this.pending);
    for (const c of this.clients) c.reply.raw.end();
    this.clients.clear();
  }
}
