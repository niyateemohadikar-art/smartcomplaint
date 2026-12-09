import { connectDatabase } from './config/db.js';
import { getEnvConfig } from './config/env.js';
import { createApp } from './app.js';
import { seedDatabase } from './seed.js';

async function bootstrap() {
  const env = getEnvConfig({ requireSecrets: true });
  await connectDatabase(env.mongoUri);

  if (process.env.SEED_ON_BOOT === 'true') {
    const seeded = await seedDatabase();
    console.log(
      `[ResolveAI API] Seeded ${seeded.departmentsCount} departments and ${seeded.usersCount} users.`
    );
  }

  const app = createApp({
    clientOrigin: env.clientOrigin,
    enableLogs: env.nodeEnv !== 'test',
  });

  app.listen(env.port, () => {
    console.log(`[ResolveAI API] Listening on http://127.0.0.1:${env.port}`);
  });
}

bootstrap().catch((error) => {
  console.error('[ResolveAI API] Startup failed:', error.message);
  process.exit(1);
});
