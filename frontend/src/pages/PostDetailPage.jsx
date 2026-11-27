import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NestedComments from '../components/NestedComments';
import { Heart, MessageSquare, ArrowLeft, UserPlus, UserCheck, Edit3, Trash2 } from 'lucide-react';

export default function PostDetailPage() {
  const { id } = useParams();
  const { user, token, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  useEffect(() => {
    const fetchPost = async () => {
      setLoading(true);
      try {
        const headers = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch(`/api/posts/${id}`, { headers });
        const data = await res.json();

        if (res.ok) {
          setPost(data.post);
          const currentUserId = user?.id || user?._id;
          const userLiked = Array.isArray(data.post.likes) && data.post.likes.some(l => (l._id || l.id || l) === currentUserId);
          setLiked(userLiked);
          setLikesCount(data.post.likes?.length || 0);

          // Check if user is following this author
          const authorId = data.post.author?._id || data.post.author?.id;
          if (token && authorId && currentUserId && authorId !== currentUserId) {
            checkFollowingStatus(authorId);
          }
        } else {
          setError(data.error || 'Post not found');
        }
      } catch (err) {
        setError('Failed to load article');
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [id, token, user]);

  const checkFollowingStatus = async (authorId) => {
    try {
      const res = await fetch(`/api/users/${authorId}/is-following`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setIsFollowing(data.isFollowing);
      }
    } catch (err) {
      console.error('Error checking follow status:', err);
    }
  };

  const handleLike = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    setLiked(!liked);
    setLikesCount(prev => (liked ? Math.max(0, prev - 1) : prev + 1));

    try {
      const res = await fetch(`/api/posts/${id}/like`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setLiked(data.liked);
        setLikesCount(data.likesCount);
      }
    } catch (err) {
      console.error('Failed to toggle like:', err);
    }
  };

  const handleToggleFollow = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    const authorId = post.author?._id || post.author?.id;
    if (!authorId || followLoading) return;

    setFollowLoading(true);
    try {
      const res = await fetch(`/api/users/${authorId}/follow`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setIsFollowing(data.following);
      }
    } catch (err) {
      console.error('Failed to toggle follow:', err);
    } finally {
      setFollowLoading(false);
    }
  };

  const handleDeletePost = async () => {
    if (!window.confirm('Are you sure you want to delete this story?')) return;

    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        navigate('/');
      }
    } catch (err) {
      console.error('Failed to delete post:', err);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '6rem 0' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading story...</p>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '6rem 0' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Article Not Available</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>{error || 'This post may have been removed or is in draft mode.'}</p>
        <Link to="/" className="btn btn-primary">
          Back to Explore
        </Link>
      </div>
    );
  }

  const authorId = post.author?._id || post.author?.id;
  const isOwner = user && (user.id === authorId || user._id === authorId);
  const canManage = isOwner || isAdmin;

  return (
    <div className="container" style={{ paddingBottom: '5rem' }}>
      <div style={{ maxWidth: '768px', margin: '1.5rem auto 0 auto' }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem', fontWeight: 600 }}>
          <ArrowLeft size={16} />
          <span>Back to Feed</span>
        </Link>
      </div>

      <article className="post-detail">
        {/* Title */}
        <h1 className="post-detail-title">{post.title}</h1>

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1.5rem' }}>
            {post.tags.map((tag, idx) => (
              <span key={idx} className="tag-pill" onClick={() => navigate(`/?tag=${encodeURIComponent(tag)}`)}>
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Author Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 0', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', marginBottom: '2rem' }}>
          <Link to={`/profile/${authorId}`} style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div className="avatar">
              {post.author?.avatar ? (
                <img src={post.author.avatar} alt={post.author.username} style={{ width: '100%', height: '100%', borderRadius: '50%' }} />
              ) : (
                post.author?.username?.charAt(0).toUpperCase() || 'A'
              )}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>{post.author?.username}</span>
                <span className={`author-role ${post.author?.role}`}>{post.author?.role}</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
                Published on {new Date(post.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </div>
            </div>
          </Link>

          {/* Follow Button or Edit/Delete */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {user && !isOwner && (
              <button
                onClick={handleToggleFollow}
                disabled={followLoading}
                className={`btn ${isFollowing ? 'btn-outline' : 'btn-primary'}`}
                style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}
              >
                {isFollowing ? (
                  <>
                    <UserCheck size={16} />
                    <span>Following</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={16} />
                    <span>Follow</span>
                  </>
                )}
              </button>
            )}

            {canManage && (
              <>
                <Link to={`/edit/${post._id}`} className="btn btn-outline" style={{ padding: '0.45rem 0.75rem' }}>
                  <Edit3 size={16} />
                </Link>
                <button onClick={handleDeletePost} className="btn btn-danger" style={{ padding: '0.45rem 0.75rem' }}>
                  <Trash2 size={16} />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="post-content">
          {post.content}
        </div>

        {/* Interactive Post Footer */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', padding: '1.25rem 0', borderTop: '1px solid var(--border)' }}>
          <button
            onClick={handleLike}
            className={`action-btn ${liked ? 'liked' : ''}`}
            style={{ fontSize: '1rem', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-md)', background: liked ? 'var(--accent-light)' : 'var(--bg-muted)' }}
          >
            <Heart size={20} fill={liked ? 'currentColor' : 'none'} />
            <span>{likesCount} {likesCount === 1 ? 'Like' : 'Likes'}</span>
          </button>

          <a href="#comments" className="action-btn" style={{ fontSize: '1rem' }}>
            <MessageSquare size={20} />
            <span>Discussion</span>
          </a>
        </div>

        {/* Nested Comments Component */}
        <NestedComments postId={post._id} postAuthorId={authorId} />
      </article>
    </div>
  );
}
