import mongoose from 'mongoose';
import config from './index.js';

// Conecta no MongoDB com retry — não derruba o processo se o banco ainda não subiu.
export async function connectDB({ retryDelayMs = 5000 } = {}) {
  const safeUri = config.mongoUri.replace(/:([^:@]+)@/, ':***@');

  while (true) {
    try {
      await mongoose.connect(config.mongoUri);
      console.log('[db] MongoDB conectado:', safeUri);
      return;
    } catch (err) {
      console.error('[db] Erro ao conectar no MongoDB:', err.message);
      console.error(`[db] Nova tentativa em ${retryDelayMs / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }
}
