const express = require('express');
const router = express.Router();
const {
  createPost,
  getPosts,
  getFeed,
  getMyDrafts,
  getPostById,
  updatePost,
  deletePost,
  likePost
} = require('../controllers/postController');
const { verifyToken, optionalAuth } = require('../middleware/auth');

// Public post discovery
router.get('/', getPosts);

// Protected feeds and drafts (Defined before /:id)
router.get('/feed', verifyToken, getFeed);
router.get('/my-drafts', verifyToken, getMyDrafts);

// Single post view (optional auth allows author to preview their draft)
router.get('/:id', optionalAuth, getPostById);

// Protected actions
router.post('/', verifyToken, createPost);
router.put('/:id', verifyToken, updatePost);
router.delete('/:id', verifyToken, deletePost);
router.post('/:id/like', verifyToken, likePost);

module.exports = router;
