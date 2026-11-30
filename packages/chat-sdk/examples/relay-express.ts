/**
 * Minimal reference relay route for RelayTransport — run this on YOUR backend,
 * never ship DBOT_TENANT_API_KEY to the browser. This is the one piece of
 * backend glue a tenant has to write for the POC transport; it's deliberately
 * tiny because it's a transparent passthrough, not business logic.
 *
 * Usage: point RelayTransport({ endpoint: 'https://your-api.example.com/api/dbot-relay' })
 * at wherever you mount this route.
 */
import express from 'express';

const router = express.Router();

const DBOT_BASE_URL = process.env.DBOT_BASE_URL ?? 'https://your-dbot-host.example.com';
const DBOT_TENANT_API_KEY = process.env.DBOT_TENANT_API_KEY ?? '';

router.post('/dbot-relay', express.json(), async (req, res) => {
  const { threadId, text } = req.body as { threadId?: string; text?: string };
  if (!threadId || !text) {
    res.status(400).json({ message: 'threadId and text are required' });
    return;
  }

  const response = await fetch(`${DBOT_BASE_URL}/v1/threads/${threadId}/messages`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-tenant-api-key': DBOT_TENANT_API_KEY,
    },
    body: JSON.stringify({ text }),
  });

  const body = await response.json();
  res.status(response.status).json(body);
});

export default router;
