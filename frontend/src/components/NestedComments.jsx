import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { MessageSquare, Reply, Trash2, Send } from 'lucide-react';

export default function NestedComments({ postId, postAuthorId }) {
  const { user, token, isAdmin } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyContent, setReplyContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchComments = async () => {
    try {
      const res = await fetch(`/api/comments/post/${postId}`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.comments || []);
      }
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [postId]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/comments/post/${postId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ content: newComment.trim() })
      });
      if (res.ok) {
        setNewComment('');
        fetchComments();
      }
    } catch (err) {
      console.error('Failed to add comment:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddReply = async (parentCommentId) => {
    if (!replyContent.trim() || !user) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/comments/post/${postId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          content: replyContent.trim(),
          parentComment: parentCommentId
        })
      });
      if (res.ok) {
        setReplyContent('');
        setReplyingTo(null);
        fetchComments();
      }
    } catch (err) {
      console.error('Failed to reply:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment and its replies?')) return;

    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        fetchComments();
      }
    } catch (err) {
      console.error('Failed to delete comment:', err);
    }
  };

  const renderComment = (comment, isReply = false) => {
    const isOwner = user && (user.id === comment.author?._id || user._id === comment.author?._id);
    const isPostAuthor = user && (user.id === postAuthorId || user._id === postAuthorId);
    const canDelete = isOwner || isPostAuthor || isAdmin;

    return (
      <div key={comment._id} className={`comment-card ${isReply ? 'comment-nested' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div className="avatar" style={{ width: '28px', height: '28px', fontSize: '0.75rem' }}>
              {comment.author?.username?.charAt(0).toUpperCase() || 'U'}
            </div>
            <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{comment.author?.username}</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
              {new Date(comment.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
            </span>
          </div>

          {canDelete && (
            <button
              onClick={() => handleDeleteComment(comment._id)}
              style={{ color: '#ef4444', opacity: 0.7 }}
              title="Delete Comment"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        <p style={{ fontSize: '0.9rem', color: '#334155', whiteSpace: 'pre-line', marginBottom: '0.5rem' }}>
          {comment.content}
        </p>

        {/* Reply toggle */}
        {user && !isReply && (
          <button
            onClick={() => setReplyingTo(replyingTo === comment._id ? null : comment._id)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 600 }}
          >
            <Reply size={13} />
            <span>{replyingTo === comment._id ? 'Cancel Reply' : 'Reply'}</span>
          </button>
        )}

        {/* Reply form */}
        {replyingTo === comment._id && (
          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
            <input
              type="text"
              placeholder={`Replying to ${comment.author?.username}...`}
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              className="form-input"
              style={{ padding: '0.4rem 0.65rem', fontSize: '0.85rem' }}
            />
            <button
              onClick={() => handleAddReply(comment._id)}
              disabled={submitting || !replyContent.trim()}
              className="btn btn-primary"
              style={{ padding: '0.4rem 0.85rem', fontSize: '0.85rem' }}
            >
              Post
            </button>
          </div>
        )}

        {/* Nested replies list */}
        {comment.replies && comment.replies.length > 0 && (
          <div style={{ marginTop: '0.5rem' }}>
            {comment.replies.map((reply) => renderComment(reply, true))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div id="comments" className="comments-section">
      <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <MessageSquare size={20} color="var(--primary)" />
        <span>Discussion ({comments.reduce((acc, c) => acc + 1 + (c.replies?.length || 0), 0)})</span>
      </h3>

      {/* Add new top-level comment */}
      {user ? (
        <form onSubmit={handleAddComment} style={{ marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <textarea
              placeholder="What are your thoughts on this story? Leave a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              rows={3}
              className="form-input"
              style={{ resize: 'vertical' }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button
              type="submit"
              disabled={submitting || !newComment.trim()}
              className="btn btn-primary"
            >
              <Send size={15} />
              <span>Comment</span>
            </button>
          </div>
        </form>
      ) : (
        <div style={{ padding: '1rem', background: '#f1f5f9', borderRadius: '8px', textAlign: 'center', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
          Please <a href="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>sign in</a> to join the discussion.
        </div>
      )}

      {/* Comments list */}
      {loading ? (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1.5rem' }}>Loading discussion...</div>
      ) : comments.length === 0 ? (
        <div style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '2rem' }}>
          No comments yet. Be the first to share your thoughts!
        </div>
      ) : (
        <div>
          {comments.map((comment) => renderComment(comment))}
        </div>
      )}
    </div>
  );
}
