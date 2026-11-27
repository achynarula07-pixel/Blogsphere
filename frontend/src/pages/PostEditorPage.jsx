import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Send, Save, Eye, Edit3 } from 'lucide-react';

export default function PostEditorPage() {
  const { id } = useParams(); // If present, edit mode
  const isEditMode = Boolean(id);

  const { user, token, isAuthor } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [state, setState] = useState('published'); // 'published' or 'draft'
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEditMode);
  const [error, setError] = useState('');
  const [previewTab, setPreviewTab] = useState(false);

  // If edit mode, load existing post
  useEffect(() => {
    if (isEditMode) {
      const loadPost = async () => {
        try {
          const res = await fetch(`/api/posts/${id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const data = await res.json();
          if (res.ok && data.post) {
            setTitle(data.post.title);
            setContent(data.post.content);
            setTagsInput(data.post.tags ? data.post.tags.join(', ') : '');
            setState(data.post.state || 'published');
          } else {
            setError(data.error || 'Failed to load post');
          }
        } catch (err) {
          setError('Failed to load post');
        } finally {
          setInitialLoading(false);
        }
      };
      loadPost();
    }
  }, [id, isEditMode, token]);

  const handleSubmit = async (submitState) => {
    setError('');
    if (!title.trim() || !content.trim()) {
      setError('Please provide both a title and content for your article.');
      return;
    }

    setLoading(true);
    const postState = submitState || state;

    const parsedTags = tagsInput
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);

    try {
      const url = isEditMode ? `/api/posts/${id}` : '/api/posts';
      const method = isEditMode ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          tags: parsedTags,
          state: postState
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save post');
      }

      const savedPostId = data.post?._id || id;
      navigate(`/posts/${savedPostId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '6rem 0' }}>
        <h2>Sign In Required</h2>
        <p style={{ color: 'var(--text-muted)', margin: '1rem 0' }}>Please sign in to write articles on BlogSphere.</p>
        <Link to="/login" className="btn btn-primary">Sign In</Link>
      </div>
    );
  }

  if (!isAuthor) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '6rem 0' }}>
        <h2>Author Account Required</h2>
        <p style={{ color: 'var(--text-muted)', margin: '1rem 0' }}>
          Your current account role is <strong>Reader</strong>. Only Author accounts have permission to write and publish articles.
        </p>
        <Link to="/" className="btn btn-primary">Return to Feed</Link>
      </div>
    );
  }

  if (initialLoading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '6rem 0' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading article editor...</p>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '860px', paddingBottom: '6rem' }}>
      {/* Top action bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '2rem 0 1.5rem 0' }}>
        <button onClick={() => navigate(-1)} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontWeight: 600 }}>
          <ArrowLeft size={16} />
          <span>Cancel</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {/* Preview toggle */}
          <button
            type="button"
            onClick={() => setPreviewTab(!previewTab)}
            className="btn btn-ghost"
            style={{ fontSize: '0.85rem' }}
          >
            {previewTab ? <Edit3 size={16} /> : <Eye size={16} />}
            <span>{previewTab ? 'Edit' : 'Preview'}</span>
          </button>

          {/* Save Draft */}
          <button
            type="button"
            disabled={loading}
            onClick={() => handleSubmit('draft')}
            className="btn btn-outline"
          >
            <Save size={16} />
            <span>Save Draft</span>
          </button>

          {/* Publish */}
          <button
            type="button"
            disabled={loading}
            onClick={() => handleSubmit('published')}
            className="btn btn-primary"
          >
            <Send size={16} />
            <span>{isEditMode ? 'Update & Publish' : 'Publish Story'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '0.85rem 1rem', background: '#fee2e2', color: '#991b1b', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
          {error}
        </div>
      )}

      {/* Editor Content Area */}
      {previewTab ? (
        <div style={{ background: 'white', padding: '2.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', minHeight: '400px' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: '0.5rem', textTransform: 'uppercase', fontWeight: 700 }}>
            Preview Mode • State: {state.toUpperCase()}
          </div>
          <h1 style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: '1rem' }}>{title || 'Untitled Story'}</h1>
          <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '2rem' }}>
            {tagsInput.split(',').filter(Boolean).map((t, i) => (
              <span key={i} className="tag-pill">#{t.trim()}</span>
            ))}
          </div>
          <div className="post-content">{content || 'No content written yet...'}</div>
        </div>
      ) : (
        <div style={{ background: 'white', padding: '2.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
          {/* Title */}
          <input
            type="text"
            placeholder="Title of your story..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{
              width: '100%',
              fontSize: '2rem',
              fontWeight: 800,
              border: 'none',
              outline: 'none',
              marginBottom: '1.25rem',
              color: 'var(--text-main)'
            }}
          />

          {/* Tags */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)', fontWeight: 600 }}>Tags:</span>
            <input
              type="text"
              placeholder="e.g. Technology, WebDev, Design (comma separated)"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                fontSize: '0.9rem',
                color: 'var(--text-main)'
              }}
            />
          </div>

          {/* Content Area */}
          <textarea
            placeholder="Tell your story... Write engaging articles, insights, and lessons learned."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={16}
            style={{
              width: '100%',
              border: 'none',
              outline: 'none',
              fontSize: '1.1rem',
              lineHeight: '1.7',
              fontFamily: 'var(--font-serif)',
              color: '#1e293b',
              resize: 'vertical'
            }}
          />
        </div>
      )}
    </div>
  );
}
