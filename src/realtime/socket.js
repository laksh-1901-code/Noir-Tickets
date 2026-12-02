const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../modules/auth/user.model');
const bus = require('../utils/bus');

module.exports = function attachRealtime(httpServer) {
  const io = new Server(httpServer);

  // Identify the socket from the JWT (if any)
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (token) socket.user = await User.findById(jwt.verify(token, process.env.JWT_SECRET).id);
    } catch { /* bad token -> anonymous */ }
    next();
  });

  io.on('connection', (socket) => {
    if (socket.user) {
      socket.join(`user:${socket.user._id}`);
      if (socket.user.role === 'admin') socket.join('admins');
    }
    socket.on('event:join', (id) => socket.join(`event:${id}`));
    socket.on('event:leave', (id) => socket.leave(`event:${id}`));

    socket.on('chat:send', ({ eventId, text }) => {
      const clean = String(text || '').trim().slice(0, 280);
      if (!socket.user || !clean) return;
      io.to(`event:${eventId}`).emit('chat:message', { name: socket.user.name, text: clean, at: Date.now() });
    });
  });

  // bus -> sockets
  bus.on('seats:changed', (p) => {
    io.to(`event:${p.eventId}`).emit('seats:changed', p);                                  // seat-map viewers
    io.emit('availability', { eventId: p.eventId, seatsLeft: p.seatsLeft });               // everyone's list
  });
  bus.on('reservation:made', (p) => {
    io.to(`user:${p.customerId}`).emit('reservation:made', p);
    io.to('admins').emit('admin:alert', p);
  });

  return io;
};
