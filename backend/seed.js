const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');
const Post = require('./models/Post');
const Comment = require('./models/comment');
const Follow = require('./models/follow');
const Notification = require('./models/notification');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/blogsphere';

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('[Seed] Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Post.deleteMany({}),
      Comment.deleteMany({}),
      Follow.deleteMany({}),
      Notification.deleteMany({})
    ]);

    console.log('[Seed] Cleared old collections');

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('password123', salt);

    // Create demo users
    const [admin, author1, author2, reader] = await User.create([
      {
        username: 'admin_sarah',
        email: 'admin@blogsphere.com',
        password: passwordHash,
        role: 'Admin',
        bio: 'Platform Administrator & Tech Enthusiast.',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80'
      },
      {
        username: 'alex_developer',
        email: 'alex@blogsphere.com',
        password: passwordHash,
        role: 'Author',
        bio: 'Full-stack software architect writing about React, Node.js, and high-concurrency systems.',
        avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=250&q=80'
      },
      {
        username: 'priya_tech',
        email: 'priya@blogsphere.com',
        password: passwordHash,
        role: 'Author',
        bio: 'AI researcher and web developer exploring graph networks and real-time social platforms.',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=250&q=80'
      },
      {
        username: 'jordan_reader',
        email: 'reader@blogsphere.com',
        password: passwordHash,
        role: 'Reader',
        bio: 'Avid tech reader and open-source enthusiast.',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=250&q=80'
      }
    ]);

    // Create Follow relationships
    await Follow.create([
      { follower: reader._id, following: author1._id },
      { follower: reader._id, following: author2._id },
      { follower: author1._id, following: author2._id }
    ]);

    // Create Sample Posts
    const post1 = await Post.create({
      title: 'Building Scalable Full-Stack Social Apps with the MERN Stack in 2026',
      content: `The modern web is defined by real-time interactivity, instant updates, and personalized feeds.

When designing social blogging platforms like BlogSphere, performance is built on a few core pillars:

1. Text-indexed search engines directly in MongoDB for instant title and content lookups.
2. Room-based WebSockets with Socket.IO so users receive notifications without refreshing their browser.
3. Threaded discussions using nested document schemas to handle deep conversation replies cleanly.
4. Role-Based Access Control (RBAC) ensuring separation between Readers, Authors, and Administrators.

With React's Context API and clean RESTful design, creating engaging user experiences has never been smoother.`,
      author: author1._id,
      state: 'published',
      tags: ['WebDev', 'JavaScript', 'Architecture', 'Tech'],
      likes: [author2._id, reader._id]
    });

    const post2 = await Post.create({
      title: 'Why Live Real-Time Notifications Change Social Interactivity',
      content: `Polling an API every 5 seconds wastes server bandwidth and battery life. By leveraging bidirectional WebSocket connections, server events such as post likes, comments, and new followers can be broadcast to individual user rooms in milliseconds.

In our BlogSphere architecture:
- When a reader clicks Like, the server records the interaction in MongoDB and simultaneously emits a notification event over the author's private socket room.
- The author's browser immediately receives the event and renders a live badge and toast popup without polling.

This creates the responsive, dynamic experience users expect from modern web platforms.`,
      author: author2._id,
      state: 'published',
      tags: ['Tech', 'AI', 'Startup', 'Productivity'],
      likes: [author1._id, reader._id]
    });

    const post3 = await Post.create({
      title: 'Draft: Thoughts on Clean Component Design',
      content: `This article is currently a draft exploring reusable React component structures and decoupled styling.`,
      author: author1._id,
      state: 'draft',
      tags: ['Design', 'WebDev']
    });

    // Create Nested Comments
    const comment1 = await Comment.create({
      post: post1._id,
      author: reader._id,
      content: 'Fantastic overview! The explanation of WebSocket user rooms makes total sense.',
      parentComment: null
    });

    await Comment.create({
      post: post1._id,
      author: author1._id,
      content: 'Thank you Jordan! Glad you enjoyed the breakdown.',
      parentComment: comment1._id
    });

    // Create Notifications
    await Notification.create([
      {
        recipient: author1._id,
        sender: reader._id,
        type: 'like',
        post: post1._id,
        read: false
      },
      {
        recipient: author1._id,
        sender: reader._id,
        type: 'comment',
        post: post1._id,
        read: false
      },
      {
        recipient: author2._id,
        sender: reader._id,
        type: 'follow',
        read: false
      }
    ]);

    console.log('[Seed] Database seeded with 4 users, 3 posts (including 1 draft), follows, comments, and notifications!');
    process.exit(0);
  } catch (err) {
    console.error('[Seed Error]:', err);
    process.exit(1);
  }
}

seed();
