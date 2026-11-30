import { hashPassword } from 'better-auth/crypto';
import 'dotenv/config';
import crypto from 'node:crypto';
import pg from 'pg';

const { Client } = pg;

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME?.trim() || 'Administrator';
  const username =
    process.env.SEED_ADMIN_USERNAME?.trim() || email?.split('@')[0] || 'admin';

  if (!email) {
    console.log(
      '[seed] Skipping admin seed: SEED_ADMIN_EMAIL is not configured.',
    );
    return;
  }

  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      'DIRECT_URL or DATABASE_URL must be set to run admin seeding.',
    );
  }

  const client = new Client({ connectionString });
  await client.connect();

  try {
    await client.query('BEGIN');

    const { rows: existingUsers } = await client.query(
      'SELECT "id", "role", "emailVerified", "username" FROM "user" WHERE "email" = $1 LIMIT 1',
      [email],
    );

    const now = new Date();
    let userId;

    if (existingUsers.length === 0) {
      if (!password) {
        throw new Error(
          'SEED_ADMIN_PASSWORD must be set when creating a new admin user.',
        );
      }

      userId = crypto.randomUUID();
      const hashedPassword = await hashPassword(password);

      await client.query(
        `INSERT INTO "user" (
          "id", "name", "username", "displayUsername", "email",
          "emailVerified", "role", "createdAt", "updatedAt"
        ) VALUES ($1, $2, $3, $4, $5, true, 'ADMIN', $6, $6)`,
        [userId, name, username, name, email, now],
      );

      await client.query(
        `INSERT INTO "account" (
          "id", "accountId", "providerId", "userId", "password",
          "createdAt", "updatedAt"
        ) VALUES ($1, $2, 'credential', $3, $4, $5, $5)`,
        [crypto.randomUUID(), userId, userId, hashedPassword, now],
      );

      console.log(`[seed] Created ADMIN user: ${email}`);
    } else {
      const existing = existingUsers[0];
      userId = existing.id;

      if (existing.role !== 'ADMIN' || !existing.emailVerified) {
        await client.query(
          `UPDATE "user"
           SET "role" = 'ADMIN', "emailVerified" = true, "updatedAt" = $2
           WHERE "id" = $1`,
          [userId, now],
        );
        console.log(`[seed] Elevated existing user to ADMIN: ${email}`);
      } else {
        console.log(`[seed] ADMIN user already exists: ${email}`);
      }

      if (!existing.username) {
        const { rows: usernameConflicts } = await client.query(
          'SELECT "id" FROM "user" WHERE "username" = $1 AND "id" <> $2 LIMIT 1',
          [username, userId],
        );
        if (usernameConflicts.length === 0) {
          await client.query(
            `UPDATE "user"
             SET "username" = $2, "displayUsername" = $3, "updatedAt" = $4
             WHERE "id" = $1`,
            [userId, username, name, now],
          );
        }
      }

      const { rows: credentialAccounts } = await client.query(
        `SELECT "id" FROM "account"
         WHERE "userId" = $1 AND "providerId" = 'credential'
         LIMIT 1`,
        [userId],
      );

      if (credentialAccounts.length === 0 && password) {
        const hashedPassword = await hashPassword(password);
        await client.query(
          `INSERT INTO "account" (
            "id", "accountId", "providerId", "userId", "password",
            "createdAt", "updatedAt"
          ) VALUES ($1, $2, 'credential', $3, $4, $5, $5)`,
          [crypto.randomUUID(), userId, userId, hashedPassword, now],
        );
        console.log(`[seed] Added credential login for ADMIN user: ${email}`);
      }
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('[seed] Admin seeding failed:', error);
  process.exit(1);
});
