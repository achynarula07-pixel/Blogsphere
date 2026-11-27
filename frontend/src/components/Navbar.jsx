import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { 
  Search, 
  PenSquare, 
  Bell, 
  LogOut, 
  User as UserIcon, 
  FileText,
  Heart,
  MessageSquare,
  UserPlus
} from 'lucide-react';

export default function Navbar() {
  const { user, logout, isAuthor } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();
  const [searchTerm, setSearchTerm] = useState('');
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const notifRef = useRef();
  const profileRef = useRef();

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifs(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/?search=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      navigate('/');
    }
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case 'like':
        return <Heart size={16} color="#ec4899" fill="#ec4899" />;
      case 'comment':
        return <MessageSquare size={16} color="#4f46e5" />;
      case 'follow':
        return <UserPlus size={16} color="#10b981" />;
      default:
        return <Bell size={16} color="#6366f1" />;
    }
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        {/* Brand */}
        <Link to="/" className="brand-logo">
          <div className="brand-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <span>BlogSphere</span>
        </Link>

        {/* Search */}
        <form onSubmit={handleSearch} className="search-bar">
          <Search size={18} color="var(--text-dim)" />
          <input
            type="text"
            placeholder="Search posts by title or content..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </form>

        {/* Actions */}
        <div className="nav-actions">
          {user ? (
            <>
              {/* Write Post (Authors & Admins) */}
              {isAuthor && (
                <Link to="/write" className="btn btn-outline" style={{ borderStyle: 'dashed' }}>
                  <PenSquare size={16} />
                  <span>Write</span>
                </Link>
              )}

              {/* Notification Bell */}
              <div style={{ position: 'relative' }} ref={notifRef}>
                <button
                  className="btn btn-ghost"
                  onClick={() => setShowNotifs(!showNotifs)}
                  style={{ position: 'relative', padding: '0.5rem' }}
                  title="Notifications"
                >
                  <Bell size={20} />
                  {unreadCount > 0 && <span className="badge-unread">{unreadCount}</span>}
                </button>

                {showNotifs && (
                  <div className="notif-dropdown">
                    <div className="notif-header">
                      <span>Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllAsRead}
                          style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 600 }}
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>
                    <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
                      {notifications.length === 0 ? (
                        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.85rem' }}>
                          No notifications yet
                        </div>
                      ) : (
                        notifications.map((n) => {
                          const nId = n._id || n.id;
                          return (
                            <div
                              key={nId}
                              className={`notif-item ${!n.read ? 'unread' : ''}`}
                              onClick={() => {
                                markAsRead(nId);
                                if (n.post?._id || n.post?.id || n.postId) {
                                  navigate(`/posts/${n.post?._id || n.post?.id || n.postId}`);
                                  setShowNotifs(false);
                                }
                              }}
                              style={{ cursor: 'pointer' }}
                            >
                              <div style={{ marginTop: '2px' }}>{getNotifIcon(n.type)}</div>
                              <div style={{ flex: 1 }}>
                                <div style={{ color: 'var(--text-main)', lineHeight: 1.4 }}>
                                  {n.message ? (
                                    n.message
                                  ) : (
                                    <>
                                      <strong>{n.sender?.username || 'Someone'}</strong>{' '}
                                      {n.type === 'like' && 'liked your post'}
                                      {n.type === 'comment' && 'commented on your post'}
                                      {n.type === 'follow' && 'started following you'}
                                      {n.post?.title ? ` "${n.post.title}"` : ''}
                                    </>
                                  )}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '2px' }}>
                                  {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Avatar & Menu */}
              <div style={{ position: 'relative' }} ref={profileRef}>
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <div className="avatar">
                    {user.avatar ? (
                      <img src={user.avatar} alt={user.username} style={{ width: '100%', height: '100%', borderRadius: '50%' }} />
                    ) : (
                      user.username?.charAt(0).toUpperCase()
                    )}
                  </div>
                </button>

                {showProfileMenu && (
                  <div className="notif-dropdown" style={{ width: '220px', padding: '0.5rem' }}>
                    <div style={{ padding: '0.65rem 0.85rem', borderBottom: '1px solid var(--border)', marginBottom: '0.35rem' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{user.username}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user.email}</div>
                      <div className={`author-role ${user.role}`} style={{ display: 'inline-block', marginTop: '0.25rem' }}>
                        {user.role}
                      </div>
                    </div>

                    <Link
                      to={`/profile/${user.id || user._id}`}
                      className="btn btn-ghost"
                      style={{ width: '100%', justifyContent: 'flex-start', fontSize: '0.85rem' }}
                      onClick={() => setShowProfileMenu(false)}
                    >
                      <UserIcon size={16} />
                      <span>My Profile</span>
                    </Link>

                    {isAuthor && (
                      <Link
                        to={`/profile/${user.id || user._id}?tab=drafts`}
                        className="btn btn-ghost"
                        style={{ width: '100%', justifyContent: 'flex-start', fontSize: '0.85rem' }}
                        onClick={() => setShowProfileMenu(false)}
                      >
                        <FileText size={16} />
                        <span>My Drafts</span>
                      </Link>
                    )}

                    <div style={{ borderTop: '1px solid var(--border)', margin: '0.35rem 0' }} />

                    <button
                      onClick={() => {
                        logout();
                        setShowProfileMenu(false);
                        navigate('/login');
                      }}
                      className="btn btn-ghost"
                      style={{ width: '100%', justifyContent: 'flex-start', fontSize: '0.85rem', color: '#ef4444' }}
                    >
                      <LogOut size={16} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Link to="/login" className="btn btn-ghost">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary">
                Get Started
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
