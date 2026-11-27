const Comment = require('../models/comment');
const Post = require('../models/Post');
const Notification = require('../models/notification');

// Add a comment or reply to a post
exports.addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content, parentComment } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment content cannot be empty.' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    let parent = null;
    if (parentComment) {
      parent = await Comment.findById(parentComment);
      if (!parent) {
        return res.status(404).json({ error: 'Parent comment not found.' });
      }
    }

    const comment = new Comment({
      post: postId,
      author: req.user.id,
      content: content.trim(),
      parentComment: parentComment || null
    });

    await comment.save();
    await comment.populate('author', 'username email avatar role bio');

    // Send notification to Post author if not self
    if (post.author.toString() !== req.user.id) {
      const notification = new Notification({
        recipient: post.author,
        sender: req.user.id,
        type: 'comment',
        post: post._id
      });
      await notification.save();

      if (req.io) {
        req.io.to(`user_${post.author.toString()}`).emit('notification', {
          id: notification._id,
          type: 'comment',
          sender: {
            id: req.user.id,
            username: req.user.username,
            avatar: req.user.avatar || ''
          },
          post: {
            id: post._id,
            title: post.title
          },
          message: `${req.user.username} commented on your post "${post.title}"`,
          createdAt: notification.createdAt
        });
      }
    }

    // If this is a reply to another comment, notify the parent comment's author as well
    if (parent && parent.author.toString() !== req.user.id && parent.author.toString() !== post.author.toString()) {
      const replyNotification = new Notification({
        recipient: parent.author,
        sender: req.user.id,
        type: 'comment',
        post: post._id
      });
      await replyNotification.save();

      if (req.io) {
        req.io.to(`user_${parent.author.toString()}`).emit('notification', {
          id: replyNotification._id,
          type: 'comment',
          sender: {
            id: req.user.id,
            username: req.user.username,
            avatar: req.user.avatar || ''
          },
          post: {
            id: post._id,
            title: post.title
          },
          message: `${req.user.username} replied to your comment on "${post.title}"`,
          createdAt: replyNotification.createdAt
        });
      }
    }

    res.status(201).json({
      message: parentComment ? 'Reply posted successfully!' : 'Comment posted successfully!',
      comment
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get all comments for a post structured as nested threads
exports.getCommentsByPost = async (req, res) => {
  try {
    const { postId } = req.params;

    const allComments = await Comment.find({ post: postId })
      .populate('author', 'username email avatar role bio')
      .sort({ createdAt: 1 })
      .lean();

    // Build nested tree structure: comments map and root comments
    const commentMap = {};
    const nestedComments = [];

    allComments.forEach(comment => {
      comment.replies = [];
      commentMap[comment._id.toString()] = comment;
    });

    allComments.forEach(comment => {
      if (comment.parentComment) {
        const parentId = comment.parentComment.toString();
        if (commentMap[parentId]) {
          commentMap[parentId].replies.push(comment);
        } else {
          nestedComments.push(comment);
        }
      } else {
        nestedComments.push(comment);
      }
    });

    res.json({
      total: allComments.length,
      comments: nestedComments
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Delete comment and its nested replies
exports.deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    const post = await Post.findById(comment.post);

    const isCommentAuthor = comment.author.toString() === req.user.id;
    const isPostAuthor = post && post.author.toString() === req.user.id;
    const isAdmin = req.user.role === 'Admin';

    if (!isCommentAuthor && !isPostAuthor && !isAdmin) {
      return res.status(403).json({ error: 'Not authorized to delete this comment.' });
    }

    // Delete this comment and any child replies
    await Comment.deleteMany({
      $or: [{ _id: comment._id }, { parentComment: comment._id }]
    });

    res.json({ message: 'Comment and replies deleted successfully!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
