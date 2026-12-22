/**
 * Local-only helper to generate an encoded PBKDF2-HMAC-SHA-256 ADMIN_PASSWORD_HASH
 * for manual entry into Cloudflare Pages -> Settings -> Variables and Secrets.
 *
 * Security guarantees:
 * - Reads password from a hidden interactive terminal prompt (never CLI args).
 * - Never writes the password or hash to any file.
 * - Never logs the password.
 * - Uses 100,000 iterations to match Cloudflare Workers' Web Crypto runtime limit.
 *
 * Usage (run locally by the operator):
 *   npx tsx scripts/hash-admin-password.ts
 *
 * Optional pepper (must match ADMIN_LOGIN_PEPPER if configured in Cloudflare):
 *   Read via a second hidden prompt when you answer "y".
 */

import readline from 'node:readline';
import { DEFAULT_PBKDF2_ITERATIONS, encodePasswordHash } from '../functions/lib/adminAuth';

function readHidden(promptText: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error('Interactive TTY required. Do not pass passwords via CLI args or pipes.'));
      return;
    }

    process.stdout.write(promptText);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    let value = '';
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(Boolean(wasRaw));
          stdin.pause();
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          resolve(value);
          return;
        }
        if (ch === '\u0003') {
          stdin.setRawMode(Boolean(wasRaw));
          stdin.pause();
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          reject(new Error('Cancelled by user.'));
          return;
        }
        if (ch === '\u007f' || ch === '\b') {
          value = value.slice(0, -1);
        } else {
          value += ch;
        }
      }
    };

    stdin.on('data', onData);
  });
}

function askQuestion(promptText: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(promptText, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  if (process.argv.length > 2) {
    console.error('Refusing CLI arguments. Run without arguments so your password stays out of shell history.');
    process.exit(1);
  }

  const password = await readHidden('Enter new administrator password (hidden): ');
  if (password.length < 12) {
    console.error('Password must be at least 12 characters long (strong unique passphrase recommended).');
    process.exit(1);
  }
  const confirm = await readHidden('Confirm administrator password (hidden): ');
  if (password !== confirm) {
    console.error('Passwords did not match. Nothing generated.');
    process.exit(1);
  }

  const usePepper = (await askQuestion('Apply optional ADMIN_LOGIN_PEPPER? (y/N): ')).toLowerCase() === 'y';
  const pepper = usePepper ? await readHidden('Enter ADMIN_LOGIN_PEPPER (hidden): ') : undefined;

  const encoded = await encodePasswordHash(password, {
    iterations: DEFAULT_PBKDF2_ITERATIONS,
    pepper,
  });

  console.log('\nCopy ONLY the encoded hash below into Cloudflare Pages encrypted secret ADMIN_PASSWORD_HASH:');
  console.log(encoded);
  console.log('\nNotes:');
  console.log('- Do NOT commit this value or save it in source code.');
  console.log('- After rotating ADMIN_PASSWORD_HASH, clear existing sessions in D1:');
  console.log('  DELETE FROM admin_sessions;');
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : 'Failed to generate password hash.');
  process.exit(1);
});
