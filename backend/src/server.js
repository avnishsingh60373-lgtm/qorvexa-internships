const mongoose = require('mongoose');
const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const { startReminderScheduler } = require('./services/reminders');
const { startDailyBackupScheduler } = require('./utils/backup');
const { warmDbGuards } = require('./utils/dbGuards');

async function start() {
  try {
    await connectDB();
    warmDbGuards().catch(() => {});
    const server = app.listen(env.port, () => {
      console.log(`Qorvexa Backend running on http://localhost:${env.port}`);
    });
    server.requestTimeout = 30000;
    server.headersTimeout = 35000;
    server.keepAliveTimeout = 65000;

    const reminderTimer = startReminderScheduler();
    const backupTimer = startDailyBackupScheduler();

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(
          `Port ${env.port} is already in use. Stop the existing backend process before starting another copy.`
        );
      } else {
        console.error('Backend server error:', err.message);
      }
      if (reminderTimer) clearInterval(reminderTimer);
      if (backupTimer) clearInterval(backupTimer);
      mongoose.disconnect().finally(() => process.exit(1));
    });

    let shuttingDown = false;
    function shutdown() {
      if (shuttingDown) return;
      shuttingDown = true;
      if (reminderTimer) clearInterval(reminderTimer);
      if (backupTimer) clearInterval(backupTimer);
      server.close(() => {
        mongoose.disconnect().finally(() => process.exit(0));
      });
      setTimeout(() => process.exit(0), 2000).unref();
    }

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    console.error('Failed to start backend server:', err.message);
    process.exit(1);
  }
}

start();
