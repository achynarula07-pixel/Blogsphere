const express = require('express');
const router = express.Router();
const {
  getUserProfile,
  updateProfile,
  checkFollowing
} = require('../controllers/userController');
const {
  toggleFollow,
  getFollowers,
  getFollowing
} = require('../controllers/followController');
const { verifyToken, optionalAuth } = require('../middleware/auth');

// Profile routes
router.put('/profile', verifyToken, updateProfile);
router.get('/:id/profile', optionalAuth, getUserProfile);
router.get('/:id/is-following', verifyToken, checkFollowing);

// Follow system routes
router.post('/:userId/follow', verifyToken, toggleFollow);
router.post('/:userId/toggle', verifyToken, toggleFollow);
router.get('/:userId/followers', getFollowers);
router.get('/:userId/following', getFollowing);

// Default user profile lookup by ID
router.get('/:id', optionalAuth, getUserProfile);

module.exports = router;
