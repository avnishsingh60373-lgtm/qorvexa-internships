const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { runDatabaseBackup } = require('../utils/backup');

async function runBackup() {
  await connectDB();
  const result = await runDatabaseBackup({ manual: false });
  console.log(
    `Safe database backup saved: ${result.filename} (${result.sizeBytes} bytes, no auth hashes exported)`
  );
  await mongoose.disconnect();
}

runBackup().catch((err) => {
  console.error('Backup failed:', err.message);
  process.exit(1);
});
