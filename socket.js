const jwt = require('jsonwebtoken');

module.exports = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication error'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'sahulat_super_secret_2026');
      socket.user = decoded;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(String(socket.user.id));

    socket.on('join_booking', (bookingId) => {
      socket.join(`booking_${bookingId}`);
    });

    socket.on('location_update', ({ bookingId, lat, lng }) => {
      io.to(`booking_${bookingId}`).emit('provider_location', { bookingId, lat, lng, updatedAt: new Date() });
    });

    socket.on('chat_message', ({ bookingId, message }) => {
      io.to(`booking_${bookingId}`).emit('new_message', message);
    });
  });
};
