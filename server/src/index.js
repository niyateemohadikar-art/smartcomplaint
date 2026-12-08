import { connectDatabase } from './config/db.js';
import { getEnvConfig } from './config/env.js';
import { createApp } from './app.js';

async function bootstrap() {
  const env = getEnvConfig({ requireSecrets: true });
  await connectDatabase(env.mongoUri);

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
