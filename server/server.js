require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { initDatabase, readState } = require('./db/storeEngine');
const { createApiRouter } = require('./routes/api');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] },
});

app.use(cors());
app.use(express.json({ limit: '5mb' }));

function broadcastState(state, meta = {}) {
  io.emit('state:sync', { state, meta });
}

app.use('/api', createApiRouter(broadcastState));

io.on('connection', async (socket) => {
  const clientRole = socket.handshake.query?.role || 'unknown';
  console.log(`[RestoMe] Device connected: ${clientRole} (${socket.id})`);
  const snapshot = await readState();
  socket.emit('state:sync', { state: snapshot, meta: { initial: true } });

  socket.on('disconnect', () => {
    console.log(`[RestoMe] Device disconnected: ${clientRole} (${socket.id})`);
  });
});

const PORT = process.env.PORT || 4000;

initDatabase().then(() => {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🍽  RestoMe Central Server active on http://localhost:${PORT}`);
    console.log(`📡 Real-time Socket.io broadcasting to Biller Desktop, Kitchen TV, Waiter Tab & Manager Mobile\n`);
  });
});
