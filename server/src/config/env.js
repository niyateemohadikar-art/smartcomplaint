import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(serverRoot, '.env') });

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function cleanEnvValue(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function validateMongoUriFormat(uri) {
  if (!uri) return null;
  if (/\/\/[^/@]+:<[^>]+>@/.test(uri) || /<db_password>|<password>/i.test(uri)) {
    return 'MONGO_URI contains angle-bracket placeholders (remove < and > around the password).';
  }
  if (!/^mongodb(\+srv)?:\/\//i.test(uri)) {
    return 'MONGO_URI must start with mongodb:// or mongodb+srv://.';
  }
  return null;
}

export function getEnvConfig({ requireSecrets = true } = {}) {
  const nodeEnv = cleanEnvValue(process.env.NODE_ENV) || 'development';
  const port = parsePositiveInt(process.env.PORT, 5000);
  const mongoUri = cleanEnvValue(process.env.MONGO_URI);
  const jwtSecret = cleanEnvValue(process.env.JWT_SECRET);
  const jwtExpiresIn = cleanEnvValue(process.env.JWT_EXPIRES_IN) || '7d';
  const aiServiceUrl = (cleanEnvValue(process.env.AI_SERVICE_URL) || 'http://127.0.0.1:8000').replace(
    /\/+$/,
    ''
  );
  const aiTimeoutMs = parsePositiveInt(process.env.AI_TIMEOUT_MS, 2500);
  const baseClientOrigin = cleanEnvValue(process.env.CLIENT_ORIGIN) || 'http://localhost:5173';
  const vercelOrigins = [
    process.env.VERCEL_URL ? `https://${cleanEnvValue(process.env.VERCEL_URL)}` : '',
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${cleanEnvValue(process.env.VERCEL_PROJECT_PRODUCTION_URL)}`
      : '',
  ].filter(Boolean);
  const clientOrigin = [baseClientOrigin, ...vercelOrigins].filter(Boolean).join(',');
  const maxUploadMb = parsePositiveInt(process.env.MAX_UPLOAD_MB, 5);

  if (requireSecrets) {
    if (!mongoUri && process.env.USE_IN_MEMORY_MONGO !== 'true') {
      throw new Error('Missing required environment variable: MONGO_URI');
    }
    const uriError = validateMongoUriFormat(mongoUri);
    if (uriError) {
      throw new Error(uriError);
    }
    if (!jwtSecret || jwtSecret.length < 16) {
      throw new Error('Missing or weak environment variable: JWT_SECRET (minimum 16 characters)');
    }
  }

  return {
    nodeEnv,
    port,
    mongoUri,
    jwtSecret,
    jwtExpiresIn,
    aiServiceUrl,
    aiTimeoutMs,
    clientOrigin,
    maxUploadMb,
    maxUploadBytes: maxUploadMb * 1024 * 1024,
  };
}
