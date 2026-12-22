const { Server } = require('socket.io');
const http = require('http');
const express = require('express');
const { allowedOrigins } = require('./cors');

// Create HTTP server
const app = express();
const httpServer = http.createServer(app);

// Create Socket.IO server and attach it to HTTP server
const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins.includes('*') ? true : allowedOrigins,
    credentials: true,
  },
});

// used to store online users: { userId: socketId }
const userSocketMap = {};

// get socket id from map
const getReceiverSocketId = (userId) => userSocketMap[String(userId)];

// Handle socket connections
io.on('connection', (socket) => {
  const userId = socket.handshake.query.userId;
  if (userId) userSocketMap[String(userId)] = socket.id;

  // io.emit() sends events to all connected clients
  io.emit('getOnlineUsers', Object.keys(userSocketMap));

  socket.on('disconnect', () => {
    if (userId && userSocketMap[String(userId)] === socket.id) {
      delete userSocketMap[String(userId)];
    }
    io.emit('getOnlineUsers', Object.keys(userSocketMap));
  });
});

module.exports = { io, app, httpServer, getReceiverSocketId };
