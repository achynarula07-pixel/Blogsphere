import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import { UserCheck, UserPlus, Settings, FileText, BookOpen } from 'lucide-react';

export default function ProfilePage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user: currentUser, token, updateUser } = useAuth();

  const profileId = id || currentUser?.id || currentUser?._id;
  const isOwnProfile = currentUser && (currentUser.id === profileId || currentUser._id === profileId);

  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ followersCount: 0, followingCount: 0, postsCount: 0 });
  const [posts, setPosts] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') === 'drafts' ? 'drafts' : 'published');

  // Edit profile state
  const [showEditModal, setShowEditModal] = useState(false);
  const [bioInput, setBioInput] = useState('');
  const [avatarInput, setAvatarInput] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/users/${profileId}/profile`, { headers });
      const data = await res.json();

      if (res.ok) {
        setProfile(data.user);
        setStats(data.stats || { followersCount: 0, followingCount: 0, postsCount: 0 });
        setPosts(data.posts || []);
        setIsFollowing(data.isFollowing || false);
        setBioInput(data.user.bio || '');
        setAvatarInput(data.user.avatar || '');
      }

      // If own profile, also fetch drafts
      if (isOwnProfile && token) {
        const draftsRes = await fetch('/api/posts/my-drafts', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (draftsRes.ok) {
          const draftsData = await draftsRes.json();
          setDrafts(draftsData.drafts || []);
        }
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profileId) {
      fetchProfile();
    }
  }, [profileId, token, isOwnProfile]);

  const handleToggleFollow = async () => {
    if (!token) return;

    try {
      const res = await fetch(`/api/users/${profileId}/follow`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setIsFollowing(data.following);
        setStats(prev => ({
          ...prev,
          followersCount: data.following ? prev.followersCount + 1 : Math.max(0, prev.followersCount - 1)
        }));
      }
    } catch (err) {
      console.error('Failed to toggle follow:', err);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          bio: bioInput,
          avatar: avatarInput
        })
      });
      const data = await res.json();
      if (res.ok) {
        setProfile(data.user);
        updateUser(data.user);
        setShowEditModal(false);
      }
    } catch (err) {
      console.error('Failed to update profile:', err);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '6rem 0' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading author profile...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '6rem 0' }}>
        <h2>User Not Found</h2>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '800px', paddingBottom: '6rem' }}>
      {/* Profile Header Card */}
      <div style={{ background: 'white', padding: '2.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', margin: '2rem 0', boxShadow: 'var(--shadow-sm)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
            <div className="avatar avatar-lg">
              {profile.avatar ? (
                <img src={profile.avatar} alt={profile.username} style={{ width: '100%', height: '100%', borderRadius: '50%' }} />
              ) : (
                profile.username?.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{profile.username}</h1>
                <span className={`author-role ${profile.role}`}>{profile.role}</span>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginTop: '0.35rem', maxWidth: '480px' }}>
                {profile.bio || 'No bio written yet. Welcome to my BlogSphere stories!'}
              </p>
            </div>
          </div>

          <div>
            {isOwnProfile ? (
              <button onClick={() => setShowEditModal(true)} className="btn btn-outline">
                <Settings size={16} />
                <span>Edit Profile</span>
              </button>
            ) : (
              <button
                onClick={handleToggleFollow}
                className={`btn ${isFollowing ? 'btn-outline' : 'btn-primary'}`}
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
          </div>
        </div>

        {/* Stats bar */}
        <div style={{ display: 'flex', gap: '2.5rem', marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
          <div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)' }}>{stats.postsCount}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Published Stories</div>
          </div>
          <div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)' }}>{stats.followersCount}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Followers</div>
          </div>
          <div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)' }}>{stats.followingCount}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Following</div>
          </div>
        </div>
      </div>

      {/* Tabs for Published vs Drafts */}
      <div className="tabs-nav">
        <button
          className={`tab-btn ${activeTab === 'published' ? 'active' : ''}`}
          onClick={() => setActiveTab('published')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <BookOpen size={16} />
          <span>Published Articles ({posts.length})</span>
        </button>

        {isOwnProfile && (
          <button
            className={`tab-btn ${activeTab === 'drafts' ? 'active' : ''}`}
            onClick={() => setActiveTab('drafts')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <FileText size={16} />
            <span>My Drafts ({drafts.length})</span>
          </button>
        )}
      </div>

      {/* Posts List */}
      <div>
        {activeTab === 'published' ? (
          posts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', background: 'white', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
              <p style={{ color: 'var(--text-muted)' }}>No published stories yet.</p>
            </div>
          ) : (
            posts.map(post => (
              <PostCard
                key={post._id}
                post={{ ...post, author: profile }}
                onPostDeleted={(id) => setPosts(prev => prev.filter(p => p._id !== id))}
              />
            ))
          )
        ) : (
          drafts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', background: 'white', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
              <p style={{ color: 'var(--text-muted)' }}>No drafts saved.</p>
            </div>
          ) : (
            drafts.map(post => (
              <PostCard
                key={post._id}
                post={{ ...post, author: profile }}
                onPostDeleted={(id) => setDrafts(prev => prev.filter(p => p._id !== id))}
              />
            ))
          )
        )}
      </div>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '440px', padding: '2rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-xl)' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1.25rem' }}>Edit Author Profile</h3>
            <form onSubmit={handleUpdateProfile}>
              <div className="form-group">
                <label className="form-label">Bio</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder="Share a short bio about yourself..."
                />
              </div>

              <div className="form-group">
                <label className="form-label">Avatar Image URL</label>
                <input
                  type="url"
                  className="form-input"
                  value={avatarInput}
                  onChange={(e) => setAvatarInput(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={updating} className="btn btn-primary">
                  {updating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
