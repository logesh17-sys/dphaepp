import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '..', 'server', 'data', 'dphep.db');

const db = new Database(dbPath);

console.log('Wiping prescriptions...');
const result = db.prepare('DELETE FROM prescriptions').run();

console.log(`Successfully deleted ${result.changes} prescriptions.`);
