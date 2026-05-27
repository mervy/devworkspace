import app from './src/app.js';
import config from './src/config/index.js';
import { connectDB } from './src/config/db.js';
import { scan } from './src/services/scanner.js';

await connectDB();
await scan();

app.listen(config.port, () => {
  console.log(`[devworkspace] http://localhost:${config.port} [${config.nodeEnv}]`);
});
