const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const { startReminderScheduler } = require('./services/reminders');
const { startDailyBackupScheduler } = require('./utils/backup');

async function start() {
  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(`Qorvexa Backend running on http://localhost:${env.port}`);
      startReminderScheduler();
      startDailyBackupScheduler();
    });
  } catch (err) {
    console.error('Failed to start backend server:', err.message);
    process.exit(1);
  }
}

start();
