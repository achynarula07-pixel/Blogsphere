const Post = require('../models/Post');
const Follow = require('../models/follow');
const Notification = require('../models/notification');

// Create a new post (Only Author or Admin)
exports.createPost = async (req, res) => {
  try {
    if (req.user.role === 'Reader') {
      return res.status(403).json({
        error: 'Readers cannot create posts. Please upgrade to an Author account to publish articles.'
      });
    }

    const { title, content, state, tags } = req.body;

    if (!title || !title.trim() || !content || !content.trim()) {
      return res.status(400).json({ error: 'Title and content are required.' });
    }

    let parsedTags = [];
    if (Array.isArray(tags)) {
      parsedTags = tags.map(t => t.trim()).filter(Boolean);
    } else if (typeof tags === 'string') {
      parsedTags = tags.split(',').map(t => t.trim()).filter(Boolean);
    }

    const post = new Post({
      title: title.trim(),
      content: content.trim(),
      author: req.user.id,
      state: state === 'published' ? 'published' : 'draft',
      tags: parsedTags
    });

    await post.save();
    await post.populate('author', 'username email avatar role');

    res.status(201).json({
      message: post.state === 'published' ? 'Post published successfully!' : 'Draft saved successfully!',
      post
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get all published posts (with text-search, tag filter, author filter, pagination)
exports.getPosts = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, tag, author } = req.query;
    const query = { state: 'published' };

    if (author) {
      query.author = author;
    }

    if (tag) {
      query.tags = tag;
    }

    // Text search using Mongo text-index with fallback to regex
    if (search && search.trim()) {
      const term = search.trim();
      query.$or = [
        { title: { $regex: term, $options: 'i' } },
        { content: { $regex: term, $options: 'i' } },
        { tags: { $regex: term, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Post.countDocuments(query);
    const posts = await Post.find(query)
      .populate('author', 'username email avatar role bio')
      .populate('likes', 'username avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit) || 1,
      posts
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Personalized feed: Posts only from authors the logged-in user follows
exports.getFeed = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10 } = req.query;

    // Find all authors this user is following
    const followingList = await Follow.find({ follower: userId }).select('following');
    const followingIds = followingList.map(f => f.following);

    if (followingIds.length === 0) {
      return res.json({
        total: 0,
        page: 1,
        totalPages: 1,
        posts: [],
        message: 'You are not following any authors yet. Explore posts and follow your favorite writers!'
      });
    }

    const query = {
      state: 'published',
      author: { $in: followingIds }
    };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Post.countDocuments(query);
    const posts = await Post.find(query)
      .populate('author', 'username email avatar role bio')
      .populate('likes', 'username avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit) || 1,
      posts
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get current author's drafts
exports.getMyDrafts = async (req, res) => {
  try {
    const posts = await Post.find({
      author: req.user.id,
      state: 'draft'
    })
      .sort({ updatedAt: -1 })
      .populate('author', 'username email avatar');

    res.json({ count: posts.length, drafts: posts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get single post by ID
exports.getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username email avatar role bio')
      .populate('likes', 'username avatar');

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    // If draft, only author or admin can view
    if (post.state === 'draft') {
      if (!req.user || (post.author._id.toString() !== req.user.id && req.user.role !== 'Admin')) {
        return res.status(403).json({ error: 'This post is currently an unpublished draft.' });
      }
    }

    res.json({ post });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update post
exports.updatePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    // Ownership or admin check
    if (post.author.toString() !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Not authorized to edit this post.' });
    }

    const { title, content, state, tags } = req.body;
    if (title) post.title = title.trim();
    if (content) post.content = content.trim();
    if (state && ['draft', 'published'].includes(state)) post.state = state;
    if (typeof tags !== 'undefined') {
      post.tags = Array.isArray(tags)
        ? tags.map(t => t.trim()).filter(Boolean)
        : (typeof tags === 'string' ? tags.split(',').map(t => t.trim()).filter(Boolean) : []);
    }

    await post.save();
    await post.populate('author', 'username email avatar role bio');

    res.json({
      message: 'Post updated successfully!',
      post
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Delete post
exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    if (post.author.toString() !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Not authorized to delete this post.' });
    }

    await post.deleteOne();
    res.json({ message: 'Post deleted successfully!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Toggle like / unlike on a post
exports.likePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const userId = req.user.id;
    const likeIndex = post.likes.indexOf(userId);

    let liked = false;
    if (likeIndex === -1) {
      // Like
      post.likes.push(userId);
      liked = true;

      // Trigger notification if not liking own post
      if (post.author.toString() !== userId) {
        const notification = new Notification({
          recipient: post.author,
          sender: userId,
          type: 'like',
          post: post._id
        });
        await notification.save();
        await notification.populate('sender', 'username avatar');
        await notification.populate('post', 'title');

        // Emit real-time notification via Socket.IO
        if (req.io) {
          req.io.to(`user_${post.author.toString()}`).emit('notification', {
            id: notification._id,
            type: 'like',
            sender: {
              id: req.user.id,
              username: req.user.username,
              avatar: req.user.avatar || ''
            },
            post: {
              id: post._id,
              title: post.title
            },
            message: `${req.user.username} liked your post "${post.title}"`,
            createdAt: notification.createdAt
          });
        }
      }
    } else {
      // Unlike
      post.likes.splice(likeIndex, 1);
      liked = false;
    }

    await post.save();

    res.json({
      message: liked ? 'Post liked!' : 'Post unliked!',
      liked,
      likesCount: post.likes.length
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
