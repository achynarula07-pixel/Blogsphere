const User = require('../models/User');
const Post = require('../models/Post');
const Follow = require('../models/follow');

// Get public profile of any user / author
exports.getUserProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const followersCount = await Follow.countDocuments({ following: id });
    const followingCount = await Follow.countDocuments({ follower: id });
    const postsCount = await Post.countDocuments({ author: id, state: 'published' });

    // Fetch author's latest published posts
    const posts = await Post.find({ author: id, state: 'published' })
      .sort({ createdAt: -1 })
      .populate('likes', 'username');

    let isFollowing = false;
    if (req.user && req.user.id) {
      const followExists = await Follow.findOne({
        follower: req.user.id,
        following: id
      });
      isFollowing = !!followExists;
    }

    res.json({
      user,
      stats: {
        followersCount,
        followingCount,
        postsCount
      },
      isFollowing,
      posts
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update logged in user profile
exports.updateProfile = async (req, res) => {
  try {
    const { username, bio, avatar } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (username && username.trim() !== user.username) {
      const existing = await User.findOne({ username: username.trim() });
      if (existing) {
        return res.status(400).json({ error: 'Username is already taken.' });
      }
      user.username = username.trim();
    }

    if (typeof bio !== 'undefined') user.bio = bio;
    if (typeof avatar !== 'undefined') user.avatar = avatar;

    await user.save();

    res.json({
      message: 'Profile updated successfully!',
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        bio: user.bio,
        avatar: user.avatar
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Check if currently following a user
exports.checkFollowing = async (req, res) => {
  try {
    const { id } = req.params;
    const followExists = await Follow.findOne({
      follower: req.user.id,
      following: id
    });

    res.json({ isFollowing: !!followExists });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
