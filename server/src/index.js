import express from 'express';
import { pathToFileURL } from 'node:url';
import { connectDatabase } from './config/db.js';
import { getEnvConfig } from './config/env.js';
import { createApp } from './app.js';
import { AppError, errorHandler } from './middleware/errorHandler.js';
import { seedDatabase } from './seed.js';

const env = getEnvConfig({ requireSecrets: false });

function mapStartupErrorToAppError(err) {
  if (err instanceof AppError) {
    return err;
  }
  const msg = err?.message || '';
  if (/Missing required environment variable|Missing or weak environment variable|MONGO_URI/i.test(msg)) {
    return new AppError(msg, 500, 'SERVER_CONFIG_ERROR');
  }
  if (err?.code === 8000 || err?.code === 18 || /bad auth|authentication failed/i.test(msg)) {
    return new AppError(
      'Database authentication failed. Verify the MONGO_URI username and password in server environment variables.',
      503,
      'DATABASE_AUTH_FAILED'
    );
  }
  return new AppError(
    'Database connection unavailable. Check MONGO_URI and Atlas Network Access.',
    503,
    'DATABASE_UNAVAILABLE'
  );
}

const app = express();
app.use(async (req, _res, next) => {
  if (req.path === '/api/health') {
    return next();
  }
  try {
    const runtimeEnv = getEnvConfig({ requireSecrets: true });
    await connectDatabase(runtimeEnv.mongoUri);
    return next();
  } catch (err) {
    console.error('[ResolveAI DB Connection Error]', err?.code || err?.name, err?.message);
    return next(mapStartupErrorToAppError(err));
  }
});
app.use(
  createApp({
    clientOrigin: env.clientOrigin,
    enableLogs: env.nodeEnv !== 'test',
  })
);
app.use(errorHandler);

export default app;

const isMainModule =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  const startupEnv = getEnvConfig({ requireSecrets: true });
  await connectDatabase(startupEnv.mongoUri);

  if (process.env.SEED_ON_BOOT === 'true') {
    const seeded = await seedDatabase();
    console.log(
      `[ResolveAI API] Seeded ${seeded.departmentsCount} departments and ${seeded.usersCount} users.`
    );
  }

  app.listen(startupEnv.port, () => {
    console.log(`[ResolveAI API] Listening on http://127.0.0.1:${startupEnv.port}`);
  });
}
