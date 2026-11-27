const Follow = require('../models/follow');
const User = require('../models/User');
const Notification = require('../models/notification');

// Toggle follow / unfollow a user
exports.toggleFollow = async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    const currentUserId = req.user.id;

    if (targetUserId === currentUserId) {
      return res.status(400).json({ error: 'You cannot follow yourself.' });
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User to follow not found.' });
    }

    const existingFollow = await Follow.findOne({
      follower: currentUserId,
      following: targetUserId
    });

    if (existingFollow) {
      // Unfollow
      await existingFollow.deleteOne();
      return res.json({ message: 'User unfollowed successfully.', following: false });
    } else {
      // Follow
      const newFollow = new Follow({
        follower: currentUserId,
        following: targetUserId
      });
      await newFollow.save();

      // Create notification
      const notification = new Notification({
        recipient: targetUserId,
        sender: currentUserId,
        type: 'follow'
      });
      await notification.save();

      if (req.io) {
        req.io.to(`user_${targetUserId}`).emit('notification', {
          type: 'follow',
          sender: req.user.username,
          createdAt: notification.createdAt
        });
      }

      return res.status(201).json({ message: 'User followed successfully.', following: true });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get followers of a user
exports.getFollowers = async (req, res) => {
  try {
    const { userId } = req.params;
    const followers = await Follow.find({ following: userId })
      .populate('follower', 'username email avatar bio role')
      .sort({ createdAt: -1 });

    res.json({ count: followers.length, followers: followers.map(f => f.follower) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get users followed by a user
exports.getFollowing = async (req, res) => {
  try {
    const { userId } = req.params;
    const following = await Follow.find({ follower: userId })
      .populate('following', 'username email avatar bio role')
      .sort({ createdAt: -1 });

    res.json({ count: following.length, following: following.map(f => f.following) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
