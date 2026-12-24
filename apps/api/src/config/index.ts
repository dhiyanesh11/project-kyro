import { generateKeyPair, type JWK } from 'jose';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { exportPrivateJwk } from '../lib/tokens.js';
import { fingerprint } from '../modules/dashboard/access.js';

/** The owner's address, as a fingerprint. DASHBOARD_OWNER_EMAIL in api.env replaces it. */
const OWNER = '613146e0fb10621ac58f91718bb0160ec8bfcb6d707b4f243c89565b15670e49';

const bool = z
  .enum(['true', 'false', '1', '0', ''])
  .default('false')
  .transform((v) => v === 'true' || v === '1');
const optional = z
  .string()
  .optional()
  .transform((v) => (v ? v : undefined));

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8787),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_PATH: z.string().default('.data/ark.db'),
  WEB_ORIGINS: z.string().default('http://localhost:5173'),
  COOKIE_DOMAIN: optional,
  COOKIE_SECURE: bool,
  TRUST_CF: bool,
  PROXY_SECRET: optional,
  RENDER: optional, // set by Render itself
  JWT_ISSUER: z.string().default('http://localhost:8787'),
  JWT_AUDIENCE: z.string().default('ark100k'),
  JWT_PRIVATE_JWK: optional,
  OTP_PEPPER: optional,
  EMAIL_ENC_KEY: optional,
  EMAIL_HMAC_KEY: optional,
  SMTP_HOST: optional,
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_USER: optional,
  SMTP_PASS: optional,
  MAIL_FROM: z.string().default('ARK-100K <no-reply@localhost>'),
  MAIL_DAILY_LIMIT: z.coerce.number().int().min(0).default(300),
  // Optional second sender: used when the first is out of allowance or down.
  SMTP2_HOST: optional,
  SMTP2_PORT: z.coerce.number().int().default(587),
  SMTP2_USER: optional,
  SMTP2_PASS: optional,
  MAIL2_FROM: optional,
  MAIL2_DAILY_LIMIT: z.coerce.number().int().min(0).default(100),
  TURNSTILE_SECRET: optional,
  HIBP_CHECK: bool,
  EMAIL_DOMAIN_CHECK: bool,
  DASHBOARD_OWNER_EMAIL: optional,
  LOGIN_CODE: z.enum(['new_device', 'always']).default('new_device'),
});

export interface MailAccount {
  host: string;
  port: number;
  user: string | undefined;
  pass: string | undefined;
  from: string;
  dailyLimit: number;
}

export interface AppConfig {
  env: 'development' | 'production' | 'test';
  host: string;
  port: number;
  logLevel: string;
  databasePath: string;
  webOrigins: string[];
  cookie: { domain: string | undefined; secure: boolean };
  trustCloudflare: boolean;
  /** Set when the website forwards /api to this server (Vercel). Requests without it are refused. */
  proxySecret: string | undefined;
  jwt: { issuer: string; audience: string; privateJwk: JWK };
  otpPepper: Buffer;
  emailEncKey: Buffer;
  emailHmacKey: Buffer;
  /** In order of preference. Empty = no mail server (development only). */
  smtp: MailAccount[];
  turnstileSecret: string | undefined;
  hibpCheck: boolean;
  emailDomainCheck: boolean;
  /** Ask for an emailed code on every sign-in, not only on new devices. */
  codeOnEveryLogin: boolean;
  /** Who runs the dashboard: see modules/dashboard/access.ts. */
  dashboardOwner: string;
  /** Local development without a mail server: codes are shown on screen. */
  showCodes: boolean;
}

interface Secrets {
  JWT_PRIVATE_JWK: string;
  OTP_PEPPER: string;
  EMAIL_ENC_KEY: string;
  EMAIL_HMAC_KEY: string;
}

export async function generateSecrets(): Promise<Secrets> {
  const { privateKey } = await generateKeyPair('EdDSA', { crv: 'Ed25519', extractable: true });
  const b64 = () => randomBytes(32).toString('base64');
  return {
    JWT_PRIVATE_JWK: JSON.stringify(await exportPrivateJwk(privateKey)),
    OTP_PEPPER: b64(),
    EMAIL_ENC_KEY: b64(),
    EMAIL_HMAC_KEY: b64(),
  };
}

/** Dev/test convenience: secrets are created once and kept in .data (git-ignored). */
async function devSecrets(env: z.infer<typeof EnvSchema>): Promise<Secrets> {
  if (env.NODE_ENV === 'test') return generateSecrets();
  const file = resolve(dirname(env.DATABASE_PATH), 'dev-secrets.json');
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as Secrets;
  const secrets = await generateSecrets();
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(secrets, null, 2), { mode: 0o600 });
  return secrets;
}

function key32(name: string, b64: string): Buffer {
  const buf = Buffer.from(b64, 'base64');
  if (buf.length !== 32) throw new Error(`${name} must be 32 random bytes, base64-encoded`);
  return buf;
}

export async function loadConfig(overrides: Record<string, string | undefined> = {}): Promise<AppConfig> {
  const envFile = resolve(process.cwd(), '.env');
  if (!overrides.NODE_ENV && existsSync(envFile)) process.loadEnvFile(envFile);
  const env = EnvSchema.parse({ ...process.env, ...overrides });
  const prod = env.NODE_ENV === 'production';

  const missing = (['JWT_PRIVATE_JWK', 'OTP_PEPPER', 'EMAIL_ENC_KEY', 'EMAIL_HMAC_KEY'] as const).filter((k) => !env[k]);
  if (prod) {
    if (missing.length) throw new Error(`Missing production secrets: ${missing.join(', ')}`);
    if (!env.SMTP_HOST) throw new Error('SMTP_HOST is required in production (OTP emails)');
    if (!env.COOKIE_SECURE) throw new Error('COOKIE_SECURE must be true in production');
    const problems = productionProblems(env);
    if (problems.length) throw new Error(`Production settings need fixing:\n- ${problems.join('\n- ')}`);
  }
  const secrets = missing.length ? { ...(await devSecrets(env)), ...pick(env) } : (pick(env) as Secrets);

  return {
    env: env.NODE_ENV,
    host: env.HOST,
    port: env.PORT,
    logLevel: env.LOG_LEVEL,
    databasePath: env.DATABASE_PATH,
    webOrigins: env.WEB_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean),
    cookie: { domain: env.COOKIE_DOMAIN, secure: env.COOKIE_SECURE },
    trustCloudflare: env.TRUST_CF,
    proxySecret: env.PROXY_SECRET,
    jwt: { issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE, privateJwk: JSON.parse(unquote(secrets.JWT_PRIVATE_JWK)) as JWK },
    otpPepper: key32('OTP_PEPPER', secrets.OTP_PEPPER),
    emailEncKey: key32('EMAIL_ENC_KEY', secrets.EMAIL_ENC_KEY),
    emailHmacKey: key32('EMAIL_HMAC_KEY', secrets.EMAIL_HMAC_KEY),
    smtp: mailAccounts(env),
    turnstileSecret: env.TURNSTILE_SECRET === 'off' ? undefined : env.TURNSTILE_SECRET,
    hibpCheck: env.HIBP_CHECK,
    emailDomainCheck: env.EMAIL_DOMAIN_CHECK,
    codeOnEveryLogin: env.LOGIN_CODE === 'always',
    dashboardOwner: env.DASHBOARD_OWNER_EMAIL ? fingerprint(env.DASHBOARD_OWNER_EMAIL) : OWNER,
    showCodes: env.NODE_ENV === 'development' && !env.SMTP_HOST,
  };
}

/** In a .env file the key needs quotes; pasted into a hosting dashboard they become part of the value. */
const unquote = (v: string) => v.trim().replace(/^'([\s\S]*)'$/, '$1');

function mailAccounts(env: z.infer<typeof EnvSchema>): MailAccount[] {
  const list: MailAccount[] = [];
  if (env.SMTP_HOST) {
    list.push({ host: env.SMTP_HOST, port: env.SMTP_PORT, user: env.SMTP_USER, pass: env.SMTP_PASS, from: env.MAIL_FROM, dailyLimit: env.MAIL_DAILY_LIMIT });
  }
  if (env.SMTP2_HOST) {
    list.push({ host: env.SMTP2_HOST, port: env.SMTP2_PORT, user: env.SMTP2_USER, pass: env.SMTP2_PASS, from: env.MAIL2_FROM ?? env.MAIL_FROM, dailyLimit: env.MAIL2_DAILY_LIMIT });
  }
  return list;
}

/** Values that would let the server start but leave the live site broken or unsafe. */
function productionProblems(env: z.infer<typeof EnvSchema>): string[] {
  const placeholder = (v: string) => /localhost|127\.0\.0\.1|example\.(in|com|org)/i.test(v);
  const out: string[] = [];
  for (const o of env.WEB_ORIGINS.split(',').map((v) => v.trim()).filter(Boolean)) {
    if (placeholder(o) || !/^https:\/\/[^/\s]+$/.test(o)) out.push(`WEB_ORIGINS: "${o}" must be the live site, like https://ark.yourdomain.in (no slash at the end)`);
  }
  if (!env.WEB_ORIGINS.trim()) out.push('WEB_ORIGINS is empty');
  if (placeholder(env.JWT_ISSUER) || !env.JWT_ISSUER.startsWith('https://')) out.push('JWT_ISSUER must be the live API address, like https://api.yourdomain.in');
  if (placeholder(env.MAIL_FROM)) out.push('MAIL_FROM must use your own domain');
  if (env.PROXY_SECRET && env.PROXY_SECRET.length < 32) out.push('PROXY_SECRET must be at least 32 characters');
  if (env.RENDER && !env.PROXY_SECRET) out.push('PROXY_SECRET is empty: use the same value here and on Vercel');
  if (env.PROXY_SECRET && env.TRUST_CF) out.push('Use TRUST_CF or PROXY_SECRET, not both');
  if (!env.TURNSTILE_SECRET) out.push('TURNSTILE_SECRET is empty: without the human check, bots can use up your daily emails (write "off" to run without it anyway)');
  if (env.SMTP_HOST && (!env.SMTP_USER || !env.SMTP_PASS)) out.push('SMTP_USER and SMTP_PASS are needed to send codes');
  return out;
}

function pick(env: z.infer<typeof EnvSchema>): Partial<Secrets> {
  const out: Partial<Secrets> = {};
  for (const k of ['JWT_PRIVATE_JWK', 'OTP_PEPPER', 'EMAIL_ENC_KEY', 'EMAIL_HMAC_KEY'] as const) {
    if (env[k]) out[k] = env[k];
  }
  return out;
}
