import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { createAuthRouter } from './auth.js';
import { WorldServer } from './world.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3001);

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, game: 'Thanh Vân Ký Online Clone', ts: Date.now() });
});

app.use('/api', createAuthRouter());

// Serve built client if present
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const server = http.createServer(app);
const world = new WorldServer();
world.start();

const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (ws) => {
  world.handleConnection(ws);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[Thanh Vân Ký Server] HTTP + WebSocket listening on http://127.0.0.1:${PORT}`);
});

process.on('SIGINT', () => {
  world.stop();
  process.exit(0);
});
process.on('SIGTERM', () => {
  world.stop();
  process.exit(0);
});
