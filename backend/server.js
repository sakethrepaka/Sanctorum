const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // In production, replace with your frontend URL
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3002;

// Store room information (optional, but good for tracking)
const rooms = new Map();

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  socket.on('join-room', ({ roomId, userId }) => {
    socket.join(roomId);
    socket.userId = userId;
    socket.roomId = roomId; // Store roomId for cleanup
    console.log(`User ${userId} (Socket: ${socket.id}) joined room: ${roomId}`);

    // Get all other users already in this room
    const clients = io.sockets.adapter.rooms.get(roomId);
    const otherUsers = [];
    if (clients) {
      for (const clientId of clients) {
        if (clientId !== socket.id) {
          otherUsers.push(clientId);
        }
      }
    }

    // Send the list of existing users to the new user
    socket.emit('all-users', otherUsers);

    // Notify others in the room that a new user has joined
    socket.to(roomId).emit('user-joined', socket.id);
  });

  // WebRTC Signaling: Forwarding the Offer
  socket.on('offer', ({ target, offer }) => {
    console.log(`Forwarding offer from ${socket.id} to ${target}`);
    io.to(target).emit('offer', {
      sender: socket.id,
      offer
    });
  });

  // WebRTC Signaling: Forwarding the Answer
  socket.on('answer', ({ target, answer }) => {
    console.log(`Forwarding answer from ${socket.id} to ${target}`);
    io.to(target).emit('answer', {
      sender: socket.id,
      answer
    });
  });

  // WebRTC Signaling: Forwarding ICE Candidates
  socket.on('ice-candidate', ({ target, candidate }) => {
    console.log(`Forwarding ICE candidate from ${socket.id} to ${target}`);
    io.to(target).emit('ice-candidate', {
      sender: socket.id,
      candidate
    });
  });

  socket.on('disconnect', () => {
    const userId = socket.userId || socket.id;
    const roomId = socket.roomId;
    console.log('User disconnected:', userId);
    
    // Notify others in the room specifically
    if (roomId) {
      socket.to(roomId).emit('user-left', socket.id);
    } else {
      io.emit('user-left', socket.id);
    }
  });
});

server.listen(PORT, () => {
  console.log(`Signaling server running on http://localhost:${PORT}`);
});
