import process from 'node:process';
import console from 'node:console';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import pg from 'pg';
import { keys, lookup } from './reconcile-contacts.mjs';

const review = z.strictObject({
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  owner: z.string().trim().min(1),
  ids: z.array(z.int().positive()).min(1).max(5000),
});
const row = z.object({
  id: z.int().positive(),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  guardian: z.string(),
  language: z.string(),
  consent: z.int(),
});
const locales = new Map([
  ['English', 'en'],
  ['French', 'fr'],
  ['Arabic', 'ar'],
  ['en', 'en'],
  ['fr', 'fr'],
  ['ar', 'ar'],
]);
export function planContacts(source, target, ids) {
  const rows = z.array(row).parse(source);
  const local = lookup(rows);
  const remote = lookup(target);
  const byId = new Map(rows.map((r) => [r.id, r]));
  if (new Set(ids).size !== ids.length) throw Error('Repeated ID');
  return ids.flatMap((id) => {
    const contact = byId.get(id);
    if (!contact) throw Error('Missing contact');
    const identity = keys(contact);
    const name = contact.name.trim();
    const locale = locales.get(contact.language);
    if (
      contact.consent !== 1 ||
      contact.guardian.trim() ||
      !name ||
      name.length > 120 ||
      !locale ||
      !identity.length ||
      identity.length !==
        Number(!!contact.email.trim()) + Number(!!contact.phone.trim()) ||
      identity.some((k) => local.get(k).size !== 1 || remote.has(k))
    )
      return [];
    return [
      {
        name,
        locale,
        email: identity.find((k) => k.startsWith('email:'))?.slice(6) ?? null,
        phone: identity.find((k) => k.startsWith('phone:'))?.slice(6) ?? null,
      },
    ];
  });
}

async function stage() {
  const { DatabaseSync } = await import('node:sqlite');
  const [file, manifest, mode] = z
    .tuple([
      z.string().min(1),
      z.string().min(1),
      z.enum(['--rehearse', '--apply']),
    ])
    .parse(process.argv.slice(2));
  const { sha256, ids, owner } = review.parse(
    JSON.parse(readFileSync(manifest, 'utf8')),
  );
  function check() {
    if (
      ['-wal', '-journal'].some((s) => existsSync(file + s)) ||
      createHash('sha256').update(readFileSync(file)).digest('hex') !== sha256
    )
      throw Error('Snapshot changed');
  }
  check();
  const db = new DatabaseSync(file, { readOnly: true });
  let rows;
  try {
    rows = db
      .prepare(
        'SELECT id,name,email,phone,language,consent,guardian FROM contacts',
      )
      .all();
  } finally {
    db.close();
  }
  check();
  const client = new pg.Client({
    connectionString: z
      .string()
      .min(1)
      .parse(process.env.CRM_STAGE_DATABASE_URL),
    connectionTimeoutMillis: 10000,
    statement_timeout: 30000,
  });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query("SET LOCAL lock_timeout='3s'");
    await client.query('LOCK TABLE "Client" IN SHARE ROW EXCLUSIVE MODE');
    const target = await client.query('SELECT email, phone FROM "Client"');
    const batch = planContacts(rows, target.rows, ids);
    for (const item of batch) {
      await client.query(
        'INSERT INTO "Client" (id,"displayName",email,phone,"preferredLocale","createdByUserId","contactConsent","updatedAt") VALUES (gen_random_uuid()::text,$1,$2,$3,$4,$5,false,now())',
        [item.name, item.email, item.phone, item.locale, owner],
      );
    }
    await client.query(mode === '--apply' ? 'COMMIT' : 'ROLLBACK');
    console.log(
      JSON.stringify({
        mode,
        eligible: batch.length,
        skipped: ids.length - batch.length,
      }),
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  stage().catch(() => {
    console.error(
      'Contact staging failed. Check the snapshot, review manifest and database privately before retrying.',
    );
    process.exitCode = 1;
  });
}
