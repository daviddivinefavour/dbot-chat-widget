/**
 * Runnable reference demo — one process serves the static chat page, the
 * built SDK bundle, AND the relay route, all same-origin (no CORS needed).
 * Run from sdk/js: `npm run demo` (requires DBOT_BASE_URL + DBOT_TENANT_API_KEY
 * in the environment — never hardcode a real tenant key into this file).
 *
 * This file is the runnable counterpart to ../relay-express.ts (a router
 * snippet meant to be copied into an existing app) — same relay logic, just
 * wrapped in a standalone server so this demo works with zero setup beyond
 * `npm install` + two env vars.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = Number(process.env.PORT ?? 4100);
const DBOT_BASE_URL = process.env.DBOT_BASE_URL ?? 'http://localhost:3000';
const DBOT_TENANT_API_KEY = process.env.DBOT_TENANT_API_KEY ?? '';

if (!DBOT_TENANT_API_KEY) {
  console.error('DBOT_TENANT_API_KEY is required — set it in the environment before running this demo.');
  process.exit(1);
}

const app = express();

app.use(express.json());
app.use('/sdk', express.static(path.join(__dirname, '../../dist')));
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/dbot-relay', async (req, res) => {
  const { threadId, text } = req.body as { threadId?: string; text?: string };
  if (!threadId || !text) {
    res.status(400).json({ message: 'threadId and text are required' });
    return;
  }

  const dbotResponse = await fetch(`${DBOT_BASE_URL}/v1/threads/${threadId}/messages`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-tenant-api-key': DBOT_TENANT_API_KEY,
    },
    body: JSON.stringify({ text }),
  });

  const body = await dbotResponse.json();
  res.status(dbotResponse.status).json(body);
});

app.listen(PORT, () => {
  console.log(`Demo running at http://localhost:${PORT} (relaying to ${DBOT_BASE_URL})`);
});
