import express from 'express';
import { pathToFileURL } from 'node:url';
import { connectDatabase } from './config/db.js';
import { getEnvConfig } from './config/env.js';
import { createApp } from './app.js';
import { seedDatabase } from './seed.js';

const env = getEnvConfig({ requireSecrets: true });
await connectDatabase(env.mongoUri);

if (process.env.SEED_ON_BOOT === 'true') {
  const seeded = await seedDatabase();
  console.log(
    `[ResolveAI API] Seeded ${seeded.departmentsCount} departments and ${seeded.usersCount} users.`
  );
}

const app = express();
app.use(async (_req, _res, next) => {
  try {
    await connectDatabase(env.mongoUri);
    next();
  } catch (err) {
    next(err);
  }
});
app.use(
  createApp({
    clientOrigin: env.clientOrigin,
    enableLogs: env.nodeEnv !== 'test',
  })
);

export default app;

const isMainModule =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  app.listen(env.port, () => {
    console.log(`[ResolveAI API] Listening on http://127.0.0.1:${env.port}`);
  });
}
