import dns from 'node:dns';
import mongoose from 'mongoose';

let memoryServer = null;
let connectionPromise = null;

export async function connectDatabase(mongoUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (connectionPromise) {
    return connectionPromise;
  }

  mongoose.set('strictQuery', true);

  let effectiveUri = mongoUri;

  if (!effectiveUri && process.env.USE_IN_MEMORY_MONGO === 'true') {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    effectiveUri = memoryServer.getUri();
  }

  if (!effectiveUri) {
    throw new Error('Database connection failed: MONGO_URI is not configured.');
  }

  connectionPromise = (async () => {
    try {
      await mongoose.connect(effectiveUri, {
        autoIndex: true,
        serverSelectionTimeoutMS: 8000,
      });
    } catch (err) {
      // Fallback for local Windows DNS servers that refuse SRV queries for mongodb+srv://
      if (
        effectiveUri.startsWith('mongodb+srv://') &&
        /querySrv|ECONNREFUSED|ENOTFOUND/i.test(err?.message || '')
      ) {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        await mongoose.connect(effectiveUri, {
          autoIndex: true,
          serverSelectionTimeoutMS: 10000,
        });
      } else {
        throw err;
      }
    }
    return mongoose.connection;
  })();

  try {
    return await connectionPromise;
  } finally {
    connectionPromise = null;
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
