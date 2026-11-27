# BlogSphere – Social Blogging Platform
> **MERN Capstone Project** • Fully Functional Social Publishing & Interaction System

BlogSphere is a full-stack social blogging platform where users can write articles, follow authors, discover trending topics, and interact through nested comments and likes with live WebSocket notifications.

---

## 🌟 Key Capstone Features

1. **Authentication & Role-Based Profiles**
   - Secure registration & login with password hashing via **Bcrypt** and signed **JWT** authentication.
   - User Roles:
     - **Reader**: Browse articles, like posts, comment, follow writers.
     - **Author**: All Reader features + write, edit, delete, draft, and publish articles.
     - **Admin**: Full administrative privileges over all posts, comments, and accounts.
   - Public author profile pages with bio, avatar, follower/following counts, and article listings.

2. **Post CRUD (Drafts, Published, Tags)**
   - Create, Read, Update, and Delete articles.
   - Dual publishing states: **Draft** (private author drafts) and **Published** (live to feed).
   - Tag system with hashtag navigation (e.g., `#WebDev`, `#AI`, `#Tech`).

3. **Follow System & Personalised Feed**
   - One-click Follow / Unfollow authors with optimistic UI updates.
   - **Explore Tab**: Discovery feed of all published articles across the platform.
   - **My Feed Tab**: Curated personalized feed containing exclusively posts from authors the user follows.

4. **Nested Comments & Likes**
   - Recursive threaded comment architecture supporting unlimited nested replies.
   - Optimistic interactive like system with live counter.
   - Comment deletion with cascade removal of child replies.

5. **Text-Index Full Search**
   - High-performance text-indexing on title and content (`postSchema.index({ title: 'text', content: 'text' })`).
   - Instant search bar with clear-filter chips.

6. **Live Notifications via Socket.IO**
   - Real-time notification system powered by **Socket.IO**.
   - User-specific private socket rooms (`user_${id}`).
   - Instant notification bell counter update and toast alert banners when someone:
     - Likes your post
     - Comments on your post
     - Follows your profile

---

## 🛠️ Tech Stack & Architecture

| Layer | Technologies |
|---|---|
| **Frontend** | React, React Router Dom v6, Context API (`AuthContext`, `SocketContext`), Fetch API, Socket.IO-Client, Lucide Icons |
| **Backend** | Node.js, Express 5, Mongoose, Dotenv, Bcrypt, JsonWebToken, Socket.IO |
| **Database** | MongoDB (Collections: `users`, `posts`, `comments`, `follows`, `notifications`) |

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js (v18+)
- MongoDB running locally on `localhost:27017`

### 1. Install Dependencies
Run from the root directory:
```bash
cd "/Users/achyutam/Downloads/dashboard/Blogsphere"
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..
```

### 2. Seed Demo Data (Optional but Recommended)
Populates the database with sample authors, readers, published articles, drafts, follows, and nested comments:
```bash
npm run seed
```

### 3. Run the Application
To run both backend and frontend concurrently with live reloading:
```bash
npm run dev
```

- **Frontend (Vite Dev Server)**: `http://localhost:3000`
- **Full-Stack / Production Server**: `http://localhost:5001`

---

## 👥 Demo User Credentials (from `npm run seed`)

All demo accounts share the password: `password123`

| Username | Email | Role | Capabilities |
|---|---|---|---|
| `alex_developer` | `alex@blogsphere.com` | **Author** | Write, publish, draft articles, follow, comment |
| `priya_tech` | `priya@blogsphere.com` | **Author** | Write, publish, draft articles, follow, comment |
| `jordan_reader` | `reader@blogsphere.com` | **Reader** | Read, like, follow authors, participate in comments |
| `admin_sarah` | `admin@blogsphere.com` | **Admin** | Full moderation & management privileges |

---

## 📡 API Endpoints Summary

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Create account (`username`, `email`, `password`, `role`)
- `POST /api/auth/login` - Authenticate and receive JWT
- `GET /api/auth/me` - Get logged-in user profile (Protected)

### Posts (`/api/posts`)
- `GET /api/posts` - Get published posts (supports `?search=...`, `?tag=...`, `?page=...`)
- `GET /api/posts/feed` - Get personalized feed of followed authors (Protected)
- `GET /api/posts/my-drafts` - Get current author's draft posts (Protected)
- `GET /api/posts/:id` - Get post by ID with comments & likes
- `POST /api/posts` - Create post (Protected, Author/Admin)
- `PUT /api/posts/:id` - Update post (Protected, Author/Admin)
- `DELETE /api/posts/:id` - Delete post (Protected, Author/Admin)
- `POST /api/posts/:id/like` - Toggle like on post (Protected)

### Comments (`/api/comments`)
- `GET /api/comments/post/:postId` - Get threaded nested comments
- `POST /api/comments/post/:postId` - Add comment or reply (`content`, `parentComment`) (Protected)
- `DELETE /api/comments/:id` - Delete comment & sub-replies (Protected)

### Users & Follows (`/api/users`)
- `GET /api/users/:id/profile` - Public author profile with stats & published stories
- `PUT /api/users/profile` - Update own bio & avatar (Protected)
- `POST /api/users/:userId/follow` - Toggle follow/unfollow author (Protected)
- `GET /api/users/:userId/followers` - List user's followers
- `GET /api/users/:userId/following` - List users being followed
- `GET /api/users/:userId/is-following` - Check follow status (Protected)

### Notifications (`/api/notifications`)
- `GET /api/notifications` - Get user's notifications (Protected)
- `PUT /api/notifications/:id/read` - Mark single notification as read (Protected)
- `PUT /api/notifications/read-all` - Mark all notifications as read (Protected)
