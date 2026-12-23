import type { EventEmitter } from 'node:events';
import type { AppConfig } from './config/index.js';
import type { DB } from './db/index.js';
import type { EmailVault } from './lib/emailVault.js';
import type { Mailer } from './lib/mailer.js';
import type { TokenService } from './lib/tokens.js';

/** Events other modules react to (e.g. the SSE hub re-broadcasts ship status). */
export interface ShipEvents {
  changed: [];
}

/** Everything a module needs, created once in buildApp and passed explicitly. */
export interface AppContext {
  config: AppConfig;
  db: DB;
  tokens: TokenService;
  vault: EmailVault;
  mailer: Mailer;
  events: EventEmitter<ShipEvents>;
}
