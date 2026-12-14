import process from 'node:process';
import console from 'node:console';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import pg from 'pg';

const identity = z.object({
  email: z.string().nullable(),
  phone: z.string().nullable(),
});
const source = identity.extend({
  consent: z.union([z.literal(0), z.literal(1)]),
});
const target = identity.extend({ archived: z.boolean(), consent: z.boolean() });

export function keys(row) {
  const email = row.email?.trim().toLowerCase();
  const phone = row.phone
    ?.replace(/[\s().-]/g, '')
    .replace(/^00/, '+')
    .replace(/^0(?=\d{9}$)/, '+213');
  return [
    email && z.email().safeParse(email).success ? 'email:' + email : null,
    phone && /^\+[1-9]\d{7,14}$/.test(phone) ? 'phone:' + phone : null,
  ].filter(Boolean);
}

export function lookup(records) {
  const index = new Map();
  for (const row of records) {
    for (const key of keys(row)) {
      const bucket = index.get(key) ?? new Set();
      bucket.add(row);
      index.set(key, bucket);
    }
  }
  return index;
}

// A candidate is a review signal only. Never transfer consent or link records by name.
export function reconcile(incoming, existing) {
  const contacts = z.array(source).parse(incoming);
  const clients = z.array(target).parse(existing);
  const local = lookup(contacts),
    platform = lookup(clients);
  const counts = {
    unidentified: 0,
    ambiguous: 0,
    newCandidate: 0,
    review: 0,
    matched: 0,
  };
  for (const contact of contacts) {
    const ids = keys(contact);
    const matches = new Set(
      ids.flatMap((key) => Array.from(platform.get(key) ?? [])),
    );
    const [client] = matches;
    if (!ids.length) counts.unidentified++;
    else if (matches.size > 1 || ids.some((key) => local.get(key).size > 1))
      counts.ambiguous++;
    else if (!client) counts.newCandidate++;
    else if (
      client.archived ||
      !client.consent ||
      !contact.consent ||
      ids.length < 2 ||
      ids.some((key) => !platform.get(key)?.has(client))
    )
      counts.review++;
    else counts.matched++;
  }
  return counts;
}

async function audit() {
  const { DatabaseSync } = await import('node:sqlite');
  const file = z.string().min(1).parse(process.argv[2]);
  const connectionString = z
    .string()
    .min(1)
    .parse(process.env.CRM_REVIEW_DATABASE_URL);
  const snapshot = new DatabaseSync(file, { readOnly: true });
  const db = new pg.Client({
    connectionString,
    connectionTimeoutMillis: 10000,
    statement_timeout: 30000,
  });
  try {
    const contacts = snapshot
      .prepare('SELECT email, phone, consent FROM contacts')
      .all();
    await db.connect();
    await db.query('BEGIN READ ONLY');
    const clients = await db.query(
      'SELECT email, phone, "contactConsent" AS consent, "archivedAt" IS NOT NULL AS archived FROM "Client"',
    );
    await db.query('ROLLBACK');
    console.log(JSON.stringify(reconcile(contacts, clients.rows)));
  } finally {
    snapshot.close();
    await db.end();
  }
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  audit().catch(() => {
    console.error(
      'Contact review failed. Check the snapshot schema, database URL and read permissions.',
    );
    process.exitCode = 1;
  });
}
