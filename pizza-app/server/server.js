require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const http = require('http');
const jwt = require('jsonwebtoken');
const cron = require('node-cron');
const { Server } = require('socket.io');
const checkStock = require('./jobs/stockCheck');

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.use('/api/auth', require('./routes/auth'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/orders', require('./routes/orders'));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL } });
app.set('io', io);
io.use((socket, next) => {
  try { socket.user = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET); next(); }
  catch { next(new Error('unauthorized')); }
});
io.on('connection', s => {
  s.join(`user:${s.user.id}`);
  if (s.user.role === 'admin') s.join('admins');
});

mongoose.connect(process.env.MONGO_URI).then(() => {
  const port = process.env.PORT || 5000;
  server.listen(port, () => console.log(`API running on http://localhost:${port}`));
  cron.schedule(process.env.STOCK_CRON || '*/30 * * * *', checkStock);
  checkStock();
}).catch(e => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
