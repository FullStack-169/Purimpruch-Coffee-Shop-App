// src/server.js
// Runtime entrypoint with graceful SIGTERM / SIGINT shutdown.

import { createApp } from './app.js';
import { createPgPool } from './config/database.js';
import { loadConfig } from './config/env.js';
import { createMemoryRepository } from './repositories/memory.repository.js';
import { createPostgresRepository } from './repositories/postgres.repository.js';

async function main() {
  const config = loadConfig();
  let pool = null;
  let repo;

  if (config.useMemoryDb) {
    repo = await createMemoryRepository({ seedDemoUsers: !config.isProduction });
  } else {
    pool = await createPgPool(config.databaseUrl);
    repo = createPostgresRepository(pool);
  }

  const app = createApp({ repo, config });
  const server = app.listen(config.port, () => {
    process.stdout.write(
      `${JSON.stringify({
        level: 'info',
        time: new Date().toISOString(),
        message: 'PunPun Coffee API started',
        port: config.port,
        mode: repo.mode,
      })}\n`
    );
  });

  const shutdown = (signal) => {
    process.stdout.write(`${JSON.stringify({ level: 'info', message: `Received ${signal}, shutting down gracefully` })}\n`);
    server.close(async () => {
      if (pool) {
        await pool.end();
      }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  process.stderr.write(`${JSON.stringify({ level: 'fatal', message: err.message })}\n`);
  process.exit(1);
});
