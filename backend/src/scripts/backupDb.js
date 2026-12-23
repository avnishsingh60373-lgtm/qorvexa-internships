const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');

async function runBackup() {
  await connectDB();
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();
  const dump = {
    createdAt: new Date().toISOString(),
    database: db.databaseName,
    collections: {},
  };

  for (const col of collections) {
    const docs = await db.collection(col.name).find({}).toArray();
    dump.collections[col.name] = docs;
  }

  const backupsDir = path.resolve(__dirname, '../../../backups');
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }
  const stamp = new Date().toISOString().slice(0, 10);
  const outFile = path.join(backupsDir, `qorvexa-backup-${stamp}.json`);
  fs.writeFileSync(outFile, JSON.stringify(dump, null, 2));
  console.log(`Database backup saved to ${outFile} (${collections.length} collections)`);
  await mongoose.disconnect();
}

runBackup().catch((err) => {
  console.error('Backup failed:', err);
  process.exit(1);
});
