import type { FastifyReply, FastifyRequest } from 'fastify';
import type { AppConfig } from '../config/index.js';
import { hmac, randomToken, sha256 } from '../lib/crypto.js';
import type { Cookies } from './cookies.js';
import { clientIp, countryOf, networkOf } from './security.js';

export interface DeviceContext {
  ip: string;
  country: string | null;
  userAgent: string | undefined;
  /** Raw device cookie value; services only ever store its hash. */
  deviceToken: string;
  deviceHash: Buffer;
  /** Keyed hash of the IP for abuse limits (never stored in clear). */
  ipHash: Buffer;
}

const DEVICE_RE = /^[A-Za-z0-9_-]{43}$/;

/** Every browser gets a random device id cookie (set on first need). */
export function deviceContext(req: FastifyRequest, reply: FastifyReply, cookies: Cookies, config: AppConfig): DeviceContext {
  let deviceToken = cookies.read(req, cookies.device);
  if (!deviceToken || !DEVICE_RE.test(deviceToken)) {
    deviceToken = randomToken(32);
    cookies.setDevice(reply, deviceToken);
  }
  const ip = clientIp(req, config);
  return {
    ip,
    country: countryOf(req, config),
    userAgent: req.headers['user-agent'],
    deviceToken,
    deviceHash: sha256(deviceToken),
    ipHash: hmac(config.otpPepper, `ip:${networkOf(ip)}`),
  };
}

/** Device hash without creating a cookie (read-only endpoints). */
export function existingDeviceHash(req: FastifyRequest, cookies: Cookies): Buffer | null {
  const t = cookies.read(req, cookies.device);
  return t && DEVICE_RE.test(t) ? sha256(t) : null;
}
