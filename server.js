import app from './src/app.js';
import config from './src/config/index.js';
import { connectDB } from './src/config/db.js';
import { scan } from './src/services/scanner.js';

// Sobe o HTTP imediatamente — não espera DB nem scan para começar a responder.
app.listen(config.port, () => {
  console.log(`[devworkspace] http://localhost:${config.port} [${config.nodeEnv}]`);
});

// Conecta no banco (com retry) e roda o scan em background, sem bloquear o boot.
await connectDB();
scan().catch((err) => console.error('[scanner] Falha na varredura:', err.message));
