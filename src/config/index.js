import 'dotenv/config';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const {
  MONGODB_USER = 'admin',
  MONGODB_PASS = '',
  MONGODB_HOST = 'localhost',
  MONGODB_PORT = '27017',
  MONGODB_DATABASE = 'my_projects',
} = process.env;

// Monta URI com credenciais individuais (senha com encode para caracteres especiais)
const mongoUri = process.env.MONGO_URI
  || `mongodb://${MONGODB_USER}:${encodeURIComponent(MONGODB_PASS)}@${MONGODB_HOST}:${MONGODB_PORT}/${MONGODB_DATABASE}?authSource=admin`;

export default {
  port: process.env.PORT || 3030,
  mongoUri,
  nodeEnv: process.env.NODE_ENV || 'development',

  // Caminhos do filesystem
  rootDir: path.resolve(__dirname, '..', '..'),
  siblingsDir: path.resolve(__dirname, '..', '..', '..'), // ../ (raiz dos projetos irmãos)

  // Diretórios internos
  viewsDir:  path.resolve(__dirname, '..', 'views'),
  publicDir: path.resolve(__dirname, '..', '..', 'public'), // _panel/public/
};
