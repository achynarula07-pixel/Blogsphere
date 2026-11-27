const express = require('express');
const router = express.Router();
const {
  addComment,
  getCommentsByPost,
  deleteComment
} = require('../controllers/commentController');
const { verifyToken } = require('../middleware/auth');

// Public: view comments for a post
router.get('/post/:postId', getCommentsByPost);

// Protected: add comment / delete comment
router.post('/post/:postId', verifyToken, addComment);
router.delete('/:id', verifyToken, deleteComment);

module.exports = router;
