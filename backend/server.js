const http = require('http');
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { Server } = require('socket.io');

// Load environment variables from .env
dotenv.config();

// Connect to MongoDB
const connectDB = require('./config/db');
connectDB();

// Import route handlers
const authRoutes = require('./routes/authRoutes');
const postRoutes = require('./routes/postRoutes');
const commentRoutes = require('./routes/commentRoutes');
const userRoutes = require('./routes/userRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

// Initialize Express application
const app = express();
const server = http.createServer(app);

// Initialize Socket.IO with CORS support
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Socket.IO event handlers
io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  // Allow client to join a personal room based on user ID for direct notifications
  socket.on('join_user_room', (userId) => {
    if (userId) {
      socket.join(`user_${userId}`);
      console.log(`[Socket.IO] Socket ${socket.id} joined personal room user_${userId}`);
    }
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
});

// Attach Socket.IO to request object so controllers can emit real-time events
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Core Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Base API Documentation endpoint
const apiDocsHandler = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to Blogsphere Backend API',
    version: '1.0.0',
    endpoints: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        me: 'GET /api/auth/me (Protected)'
      },
      posts: {
        getAll: 'GET /api/posts',
        getFeed: 'GET /api/posts/feed (Protected - Followed authors)',
        getMyDrafts: 'GET /api/posts/my-drafts (Protected)',
        getById: 'GET /api/posts/:id',
        create: 'POST /api/posts (Protected, Author/Admin)',
        update: 'PUT /api/posts/:id (Protected)',
        delete: 'DELETE /api/posts/:id (Protected)',
        like: 'POST /api/posts/:id/like (Protected)'
      },
      comments: {
        getByPost: 'GET /api/comments/post/:postId (Nested tree)',
        create: 'POST /api/comments/post/:postId (Protected, supports parentComment reply)',
        delete: 'DELETE /api/comments/:id (Protected)'
      },
      users: {
        getProfile: 'GET /api/users/:id/profile',
        updateProfile: 'PUT /api/users/profile (Protected)',
        toggleFollow: 'POST /api/users/:userId/follow (Protected)',
        followers: 'GET /api/users/:userId/followers',
        following: 'GET /api/users/:userId/following'
      },
      notifications: {
        getAll: 'GET /api/notifications (Protected)',
        markRead: 'PUT /api/notifications/:id/read (Protected)',
        markAllRead: 'PUT /api/notifications/read-all (Protected)'
      }
    }
  });
};

app.get('/api', apiDocsHandler);

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);

// Serve frontend static files if built
const frontendDist = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.url.startsWith('/api') && !req.url.startsWith('/socket.io')) {
      return res.sendFile(path.join(frontendDist, 'index.html'));
    }
    next();
  });
} else {
  app.get('/', apiDocsHandler);
}

// 404 Route Handler for undefined endpoints
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Resource not found: ${req.method} ${req.originalUrl}`
  });
});

// Centralized Global Error Handling Middleware
app.use((err, req, res, next) => {
  console.error(`[Server Error]: ${err.stack || err.message}`);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error'
  });
});

let PORT = parseInt(process.env.PORT, 10) || 5001;

function startServer(portToTry) {
  server.listen(portToTry, () => {
    console.log(`\n===========================================================`);
    console.log(`  Blogsphere Full-Stack Server running successfully!`);
    console.log(`  Port        : ${portToTry}`);
    console.log(`  Base URL    : http://localhost:${portToTry}`);
    console.log(`  Socket.IO   : Active and listening`);
    console.log(`===========================================================\n`);
  });
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.warn(`[Warning] Port ${PORT} is already in use. Retrying on port ${PORT + 1}...`);
    PORT = PORT + 1;
    setTimeout(() => startServer(PORT), 200);
  } else {
    console.error('[Server Error]:', err.message);
  }
});

// Start Server (unless running in test mode)
if (process.env.NODE_ENV !== 'test_runner') {
  startServer(PORT);
}

module.exports = { app, server, io };
