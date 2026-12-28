import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env';

let memoryServer: MongoMemoryServer | null = null;
let dbMode: 'atlas-or-local' | 'memory-server' = 'atlas-or-local';

export function getDbMode() {
  return dbMode;
}

export async function connectDB(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;

  let uri = env.MONGODB_URI.trim();
  if (!uri) {
    dbMode = 'memory-server';
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('collab_quest');
    console.log(`Started local in-memory MongoDB at ${uri}`);
  } else {
    dbMode = 'atlas-or-local';
  }

  await mongoose.connect(uri);
  console.log(`MongoDB connected (${dbMode})`);
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
