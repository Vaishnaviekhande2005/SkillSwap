import mongoose from 'mongoose';
import { app } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';

try {
  await connectDatabase();

  const server = app.listen(env.PORT, () => {
    console.info(`SkillSwap API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = (signal) => {
    console.info(`${signal} received; shutting down`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
} catch (error) {
  console.error('Unable to start SkillSwap API:', error.message);
  process.exit(1);
}
