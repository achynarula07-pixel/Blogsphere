import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import { Sparkles, Users, Search, X, TrendingUp } from 'lucide-react';

const TRENDING_TAGS = ['Tech', 'WebDev', 'JavaScript', 'AI', 'Design', 'Productivity', 'Startup'];

export default function FeedPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const currentSearch = searchParams.get('search') || '';
  const currentTag = searchParams.get('tag') || '';
  const [activeTab, setActiveTab] = useState(searchParams.get('feed') === 'following' ? 'following' : 'explore');

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPosts, setTotalPosts] = useState(0);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      let url = '/api/posts';

      if (activeTab === 'following') {
        url = '/api/posts/feed';
      } else {
        const params = new URLSearchParams();
        if (currentSearch) params.append('search', currentSearch);
        if (currentTag) params.append('tag', currentTag);
        const queryStr = params.toString();
        if (queryStr) url += `?${queryStr}`;
      }

      const headers = {};
      const token = localStorage.getItem('blogsphere_token');
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(url, { headers });
      const data = await res.json();

      if (res.ok) {
        setPosts(data.posts || []);
        setTotalPosts(data.total || (data.posts ? data.posts.length : 0));
      }
    } catch (err) {
      console.error('Failed to fetch posts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [activeTab, currentSearch, currentTag]);

  const handlePostDeleted = (deletedId) => {
    setPosts(prev => prev.filter(p => p._id !== deletedId));
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  return (
    <div className="container" style={{ paddingBottom: '4rem' }}>
      {/* Feed Tabs Navigation */}
      <div className="tabs-nav">
        <button
          className={`tab-btn ${activeTab === 'explore' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('explore');
            setSearchParams(currentTag ? { tag: currentTag } : {});
          }}
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <Sparkles size={18} />
          <span>Explore All</span>
        </button>

        {user && (
          <button
            className={`tab-btn ${activeTab === 'following' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('following');
              setSearchParams({});
            }}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Users size={18} />
            <span>My Feed (Following)</span>
          </button>
        )}
      </div>

      {/* Trending Tags Bar */}
      {activeTab === 'explore' && (
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>
            <TrendingUp size={16} />
            <span>Discover topics:</span>
          </div>
          <div className="tags-scroll">
            {TRENDING_TAGS.map((tag) => (
              <span
                key={tag}
                className={`tag-pill ${currentTag.toLowerCase() === tag.toLowerCase() ? 'active' : ''}`}
                onClick={() => {
                  if (currentTag.toLowerCase() === tag.toLowerCase()) {
                    setSearchParams({});
                  } else {
                    setSearchParams({ tag });
                  }
                }}
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Active Search/Tag filters notice */}
      {(currentSearch || currentTag) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--primary-glow)', border: '1px solid var(--border-focus)', padding: '0.75rem 1.25rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
            <Search size={16} color="var(--primary)" />
            <span>
              Showing results for: <strong>{currentSearch ? `"${currentSearch}"` : `#${currentTag}`}</strong> ({totalPosts} found)
            </span>
          </div>
          <button
            onClick={clearFilters}
            className="btn btn-ghost"
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
          >
            <X size={14} />
            <span>Clear Filter</span>
          </button>
        </div>
      )}

      {/* Feed List */}
      <main style={{ maxWidth: '800px', margin: '0 auto' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>⏳</div>
            <p>Loading curated articles...</p>
          </div>
        ) : posts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem', background: 'white', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>📖</div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              {activeTab === 'following'
                ? 'Your Feed is Empty'
                : 'No Articles Found'}
            </h3>
            <p style={{ color: 'var(--text-muted)', maxWidth: '420px', margin: '0 auto 1.5rem auto', fontSize: '0.95rem' }}>
              {activeTab === 'following'
                ? 'Follow authors you love in the Explore tab to see their latest published stories right here in your personalised feed!'
                : 'Try adjusting your search keywords or explore different tags.'}
            </p>
            {activeTab === 'following' ? (
              <button onClick={() => setActiveTab('explore')} className="btn btn-primary">
                Discover Authors
              </button>
            ) : (
              (currentSearch || currentTag) && (
                <button onClick={clearFilters} className="btn btn-outline">
                  Reset Search
                </button>
              )
            )}
          </div>
        ) : (
          posts.map((post) => (
            <PostCard key={post._id} post={post} onPostDeleted={handlePostDeleted} />
          ))
        )}
      </main>
    </div>
  );
}
