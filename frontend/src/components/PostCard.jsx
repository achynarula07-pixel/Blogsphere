import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Heart, MessageSquare, Tag, Edit3, Trash2 } from 'lucide-react';

export default function PostCard({ post, onPostDeleted }) {
  const { user, token, isAdmin } = useAuth();
  const navigate = useNavigate();

  const authorId = post.author?._id || post.author?.id || post.author;
  const isOwner = user && (user.id === authorId || user._id === authorId);
  const canManage = isOwner || isAdmin;

  const currentUserId = user?.id || user?._id;
  const initialLiked = Array.isArray(post.likes) && post.likes.some(l => (l._id || l.id || l) === currentUserId);

  const [liked, setLiked] = useState(initialLiked);
  const [likesCount, setLikesCount] = useState(Array.isArray(post.likes) ? post.likes.length : 0);
  const [likeLoading, setLikeLoading] = useState(false);

  const handleLike = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      navigate('/login');
      return;
    }

    if (likeLoading) return;
    setLikeLoading(true);

    // Optimistic UI update
    setLiked(!liked);
    setLikesCount(prev => (liked ? Math.max(0, prev - 1) : prev + 1));

    try {
      const res = await fetch(`/api/posts/${post._id}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setLiked(data.liked);
        setLikesCount(data.likesCount);
      }
    } catch (err) {
      console.error('Failed to toggle like:', err);
    } finally {
      setLikeLoading(false);
    }
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!window.confirm('Are you sure you want to delete this post?')) return;

    try {
      const res = await fetch(`/api/posts/${post._id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        if (onPostDeleted) onPostDeleted(post._id);
      }
    } catch (err) {
      console.error('Failed to delete post:', err);
    }
  };

  return (
    <article className="post-card">
      {/* Author Header */}
      <div className="post-card-author">
        <Link to={`/profile/${authorId}`} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="avatar">
            {post.author?.avatar ? (
              <img src={post.author.avatar} alt={post.author.username} style={{ width: '100%', height: '100%', borderRadius: '50%' }} />
            ) : (
              post.author?.username?.charAt(0).toUpperCase() || 'U'
            )}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="author-name">{post.author?.username || 'Unknown Author'}</span>
              <span className={`author-role ${post.author?.role || 'Author'}`}>
                {post.author?.role || 'Author'}
              </span>
            </div>
            <span className="post-date">
              {new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
        </Link>

        {/* Edit/Delete options for owner or admin */}
        {canManage && (
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.35rem' }}>
            <Link
              to={`/edit/${post._id}`}
              className="btn btn-ghost"
              style={{ padding: '0.35rem' }}
              title="Edit Post"
            >
              <Edit3 size={16} />
            </Link>
            <button
              onClick={handleDelete}
              className="btn btn-ghost"
              style={{ padding: '0.35rem', color: '#ef4444' }}
              title="Delete Post"
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Title & Preview */}
      <Link to={`/posts/${post._id}`}>
        <h2 className="post-title">{post.title}</h2>
        <p className="post-excerpt">{post.content}</p>
      </Link>

      {/* Tags */}
      {post.tags && post.tags.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
          {post.tags.map((tag, idx) => (
            <span
              key={idx}
              className="tag-pill"
              onClick={() => navigate(`/?tag=${encodeURIComponent(tag)}`)}
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer / Interaction actions */}
      <div className="post-footer">
        <div className="post-actions">
          <button
            onClick={handleLike}
            className={`action-btn ${liked ? 'liked' : ''}`}
            title={liked ? 'Unlike' : 'Like'}
          >
            <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
            <span>{likesCount}</span>
          </button>

          <Link to={`/posts/${post._id}#comments`} className="action-btn">
            <MessageSquare size={18} />
            <span>Discussion</span>
          </Link>
        </div>

        {post.state === 'draft' && (
          <span style={{ fontSize: '0.75rem', background: '#fee2e2', color: '#991b1b', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 700 }}>
            DRAFT
          </span>
        )}
      </div>
    </article>
  );
}
