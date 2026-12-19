import mongoose from 'mongoose';

export async function connectDb(uri) {
  if (!uri) throw new Error('connectDb: MongoDB URI is required.');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  const { host, name } = mongoose.connection;
  // Log only host+db name, never the full URI (keeps credentials out of logs).
  if (process.env.NODE_ENV !== 'test') {
    console.log(`[db] connected to ${host}/${name}`);
  }
  return mongoose.connection;
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
