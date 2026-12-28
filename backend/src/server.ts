import http from 'http';
import { app } from './app';
import { connectDB, getDbMode } from './config/db';
import { env } from './config/env';
import { seedIfEmpty } from './db/seed';
import { startReminderWorker } from './services/reminder.worker';
import { initSocket } from './services/socket.service';

async function bootstrap() {
  await connectDB();
  if (getDbMode() === 'memory-server') {
    await seedIfEmpty();
  }

  const server = http.createServer(app);
  initSocket(server);
  startReminderWorker(15_000);

  server.listen(env.PORT, () => {
    console.log(`Collab Quest API listening on http://localhost:${env.PORT}`);
    console.log(`Swagger Docs at http://localhost:${env.PORT}/api-docs`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start Collab Quest server:', err);
  process.exit(1);
});
