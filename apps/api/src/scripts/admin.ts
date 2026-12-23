/**
 * Operator CLI.
 *   secrets              print fresh production secrets for .env
 *   test-mail <address>  send a sample code with the SMTP settings in .env
 *   promote <username>   make a user admin
 *   demote <username>    make a user regular crew
 *   stats                passengers, sign-ups and today's emails at a glance
 *   rename <old> <new>   change a username that breaks the rules
 *   remove <username>    delete an account and free its pod
 */
import { randomBytes } from 'node:crypto';
import { usernameSchema } from '@ark/shared/schemas';
import { generateSecrets, loadConfig } from '../config/index.js';
import { audit, openDatabase } from '../db/index.js';
import { SmtpMailer, Templates } from '../lib/mailer.js';

const [command, arg, arg2] = process.argv.slice(2);

if (command === 'secrets') {
  const s = { ...(await generateSecrets()), PROXY_SECRET: randomBytes(32).toString('hex') };
  console.info(Object.entries(s).map(([k, v]) => `${k}=${k === 'JWT_PRIVATE_JWK' ? `'${v}'` : v}`).join('\n'));
} else if (command === 'test-mail' && arg) {
  const accounts = (await loadConfig()).smtp;
  if (!accounts.length) {
    console.error('SMTP_HOST is empty in apps/api/.env, so no email can be sent.');
    process.exitCode = 1;
  } else {
    let failed = false;
    for (const smtp of accounts) {
      try {
        await new SmtpMailer(smtp).send({ to: arg, ...Templates.otp('123456', `This is a test from your ARK-100K server, sent through ${smtp.host}.`, 10) });
        console.info(`Sent to ${arg} through ${smtp.host}. Check the inbox and the spam folder.`);
      } catch (err) {
        failed = true;
        console.error(`${smtp.host} refused: ${(err as Error).message}`);
      }
    }
    process.exit(failed ? 1 : 0);
  }
} else if ((command === 'promote' || command === 'demote') && arg) {
  const config = await loadConfig();
  const db = openDatabase(config.databasePath);
  const role = command === 'promote' ? 'admin' : 'crew';
  const changed = db.prepare('UPDATE users SET role = ? WHERE username = ?').run(role, arg.toLowerCase()).changes;
  if (!changed) {
    console.error(`No user @${arg}`);
    process.exitCode = 1;
  } else {
    audit(db, null, `cli.${command}`, { username: arg });
    db.prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = (SELECT id FROM users WHERE username = ?) AND revoked_at IS NULL')
      .run(Date.now(), arg.toLowerCase());
    console.info(`@${arg} is now ${role}. Their sessions were ended; they must sign in again.`);
  }
  db.close();
} else if (command === 'stats') {
  const config = await loadConfig();
  const db = openDatabase(config.databasePath);
  const one = (sql: string, ...args: unknown[]) => db.prepare(sql).pluck().get(...args) as number;
  const since = Date.now() - 24 * 3600 * 1000;
  const today = new Date().toISOString().slice(0, 10);
  console.info(`Passengers           ${one("SELECT COUNT(*) FROM pods WHERE status = 'claimed'")}`);
  console.info(`Joined, last 24 h    ${one('SELECT COUNT(*) FROM users WHERE email_verified_at > ?', since)}`);
  console.info(`Never used the code  ${one('SELECT COUNT(*) FROM users WHERE email_verified_at IS NULL')}`);
  console.info(`Active, last 24 h    ${one('SELECT COUNT(DISTINCT user_id) FROM sessions WHERE last_seen_at > ?', since)}`);
  config.smtp.forEach((m, i) => {
    const sent = (db.prepare('SELECT sent FROM mail_usage WHERE day = ? AND provider = ?').pluck().get(today, i ? 'second' : 'first') as number | undefined) ?? 0;
    console.info(`Emails today         ${sent}${m.dailyLimit ? ` of ${m.dailyLimit}` : ''} through ${m.host}`);
  });
  db.close();
} else if ((command === 'rename' && arg && arg2) || (command === 'remove' && arg)) {
  const config = await loadConfig();
  const db = openDatabase(config.databasePath);
  const from = arg.toLowerCase().replace(/^@/, '');
  const row = db.prepare('SELECT id FROM users WHERE username = ?').get(from) as { id: string } | undefined;
  if (!row) {
    console.error(`No user @${from}`);
    process.exitCode = 1;
  } else if (command === 'remove') {
    db.prepare('DELETE FROM users WHERE id = ?').run(row.id); // cascades: devices, sessions, tokens, pod
    audit(db, null, 'cli.remove', { username: from });
    console.info(`@${from} is gone and their pod is free. New page loads show it within seconds.`);
  } else {
    const to = usernameSchema.safeParse(arg2);
    if (!to.success) {
      console.error(to.error.issues[0]?.message ?? 'That username is not allowed');
      process.exitCode = 1;
    } else if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(to.data)) {
      console.error(`@${to.data} is taken`);
      process.exitCode = 1;
    } else {
      db.prepare('UPDATE users SET username = ? WHERE id = ?').run(to.data, row.id);
      audit(db, null, 'cli.rename', { from, to: to.data });
      console.info(`@${from} is now @${to.data}`);
    }
  }
  db.close();
} else {
  console.info('Usage: admin secrets | test-mail <address> | promote <username> | demote <username> | stats | rename <old> <new> | remove <username>');
  process.exitCode = 1;
}
