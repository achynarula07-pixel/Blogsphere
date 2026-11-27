const express = require('express');
const router = express.Router();
const {
  toggleFollow,
  getFollowers,
  getFollowing
} = require('../controllers/followController');
const { verifyToken } = require('../middleware/auth');

// Public: view followers and following
router.get('/:userId/followers', getFollowers);
router.get('/:userId/following', getFollowing);

// Protected: follow/unfollow
router.post('/:userId/toggle', verifyToken, toggleFollow);

module.exports = router;
