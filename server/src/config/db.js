import mongoose from 'mongoose';

let memoryServer = null;

export async function connectDatabase(mongoUri) {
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

  await mongoose.connect(effectiveUri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 5000,
  });

  return mongoose.connection;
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
