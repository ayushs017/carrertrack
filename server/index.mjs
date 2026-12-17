import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDatabase } from './db.mjs';
import { seedIfEmpty } from './seed.mjs';
import { createApp } from './app.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dbPath = process.env.CAREERTRACK_DB || path.join(rootDir, 'data', 'careertrack.db');
const distDir = path.join(rootDir, 'dist');

const db = createDatabase(dbPath);
seedIfEmpty(db);

const app = createApp(db, { distDir });
const port = Number(process.env.PORT || 3001);

app.listen(port, () => {
  console.log(`CareerTrack server running at http://localhost:${port}`);
});
