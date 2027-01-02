
let io = null;

exports.setIO = (instance) => {
  io = instance;
};

exports.getIO = () => io;

exports.emitToUser = (userId, event, payload) => {
  if (io) io.to(`user:${String(userId)}`).emit(event, payload);
};

exports.emitVolatileToUser = (userId, event, payload) => {
  if (io) io.to(`user:${String(userId)}`).volatile.emit(event, payload);
};