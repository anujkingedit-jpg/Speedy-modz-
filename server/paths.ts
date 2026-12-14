import path from 'path';

// Vercel's filesystem is read-only except /tmp (which is ephemeral).
export const DATA_DIR = process.env.VERCEL
  ? path.resolve('/tmp', 'speedy-modz-data')
  : path.resolve(process.cwd(), 'data');
