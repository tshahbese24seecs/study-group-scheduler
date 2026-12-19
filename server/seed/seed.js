import { assertEnv, env } from '../src/config/env.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { seedDatabase } from '../src/services/seed.service.js';

async function main() {
  assertEnv(['MONGODB_URI', 'SEED_PASSWORD']);
  await connectDb(env.mongoUri);
  const counts = await seedDatabase({ fresh: true, password: env.seedPassword });
  console.log(
    `[seed] done — users:${counts.users} courses:${counts.courses} sessions:${counts.sessions}`
  );
  await disconnectDb();
}

main().catch(async (err) => {
  console.error('[seed:error]', err);
  try {
    await disconnectDb();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
