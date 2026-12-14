import { createApp } from '../server/app.js';

// Vercel runs this Express app as a serverless function for every /api/* request.
const app = createApp();

export default app;
