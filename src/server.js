import { createHmac, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { loadConfig, loadEnvFile } from './config.js';
import { ConversationStore } from './conversation-store.js';
import { createMetaApi } from './meta-api.js';
import { createBot } from './bot.js';

function sendJson(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(payload));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        reject(new Error('Request body too large'));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => resolve(Buffer.concat(chunks)));
    request.on('error', reject);
  });
}

function signatureMatches(rawBody, signature, appSecret) {
  if (!appSecret) return true;
  if (!signature?.startsWith('sha256=')) return false;

  const expected = createHmac('sha256', appSecret).update(rawBody).digest('hex');
  const provided = signature.slice('sha256='.length);
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);

  return (
    expectedBuffer.length === providedBuffer.length &&
    timingSafeEqual(expectedBuffer, providedBuffer)
  );
}

export function buildServer(config = loadConfig()) {
  const store = new ConversationStore(config.conversationsFile);
  const api = createMetaApi(config);
  const bot = createBot(api, store);

  return createServer(async (request, response) => {
    const url = new URL(request.url, `http://${request.headers.host ?? 'localhost'}`);

    if (request.method === 'GET' && url.pathname === '/webhook') {
      const mode = url.searchParams.get('hub.mode');
      const token = url.searchParams.get('hub.verify_token');
      const challenge = url.searchParams.get('hub.challenge');

      if (mode === 'subscribe' && token === config.metaVerifyToken) {
        response.writeHead(200, { 'Content-Type': 'text/plain' });
        response.end(challenge ?? '');
        return;
      }

      sendJson(response, 403, { error: 'Verification failed' });
      return;
    }

    if (request.method === 'POST' && url.pathname === '/webhook') {
      try {
        const rawBody = await readBody(request);
        if (
          !signatureMatches(
            rawBody,
            request.headers['x-hub-signature-256'],
            config.metaAppSecret,
          )
        ) {
          sendJson(response, 401, { error: 'Invalid signature' });
          return;
        }

        const payload = JSON.parse(rawBody.toString('utf8'));
        const entries = payload.entry ?? [];

        for (const entry of entries) {
          for (const change of entry.changes ?? []) {
            const messages = change.value?.messages ?? [];
            for (const webhookMessage of messages) {
              const message = bot.extractMessage(webhookMessage);
              if (message) {
                await bot.handleMessage(message);
              }
            }
          }
        }

        sendJson(response, 200, { received: true });
      } catch (error) {
        console.error('Webhook error', error);
        sendJson(response, 500, { error: 'Webhook processing failed' });
      }
      return;
    }

    if (request.method === 'GET' && url.pathname === '/health') {
      sendJson(response, 200, { status: 'ok' });
      return;
    }

    sendJson(response, 404, { error: 'Not found' });
  });
}

if (process.argv[1]?.endsWith('server.js')) {
  const config = loadConfig(await loadEnvFile());
  const server = buildServer(config);
  server.listen(config.port, () => {
    console.log(`WhatsApp bot listening on port ${config.port}`);
  });
}
