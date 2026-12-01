import { connectDatabase, disconnectDatabase } from './config/database.js';
import { startServer } from './server.js';

let httpServer;

async function bootstrap() {
  try {
    const connection = await connectDatabase();
    console.log(`MongoDB connected: ${connection.name}`);
    httpServer = startServer();
  } catch (error) {
    console.error('Không thể khởi động ứng dụng:', error.message);
    process.exitCode = 1;
  }
}

async function shutdown(signal) {
  console.log(`${signal}: đang dừng ứng dụng...`);
  if (httpServer) await new Promise((resolve) => httpServer.close(resolve));
  await disconnectDatabase();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
await bootstrap();
