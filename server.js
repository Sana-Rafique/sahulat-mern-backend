require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const authRoutes = require('./routes/auth');
const serviceRoutes = require('./routes/services');
const bookingRoutes = require('./routes/bookings');
const providerRoutes = require('./routes/providers');
const walletRoutes = require('./routes/wallet');
const adminRoutes = require('./routes/admin');
const initSocket = require('./socket');

const app = express();
const server = http.createServer(app);

const allowedOrigin = process.env.CLIENT_URL || '*';
const io = new Server(server, {
  cors: { origin: allowedOrigin === '*' ? true : allowedOrigin, methods: ['GET', 'POST', 'PUT'] }
});

app.set('io', io);
initSocket(io);

app.use(cors({ origin: allowedOrigin === '*' ? true : allowedOrigin, credentials: true }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'Sahulat API Running', time: new Date() }));

app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/providers', providerRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/admin', adminRoutes);

const PORT = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/sahulat')
  .then(() => {
    console.log('MongoDB connected');
    server.listen(PORT, () => console.log(`Sahulat server listening on ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB error:', err.message);
    server.listen(PORT, () => console.log(`Sahulat server listening on ${PORT} (DB disconnected)`));
  });
