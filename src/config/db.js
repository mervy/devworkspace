import mongoose from 'mongoose';
import config from './index.js';

export async function connectDB() {
  try {
    await mongoose.connect(config.mongoUri);
    const safeUri = config.mongoUri.replace(/:([^:@]+)@/, ':***@');
    console.log('[db] MongoDB conectado:', safeUri);
  } catch (err) {
    console.error('[db] Erro ao conectar no MongoDB:', err.message);
    process.exit(1);
  }
}
