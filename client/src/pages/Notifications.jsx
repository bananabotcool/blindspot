import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api, apiRaw } from '../api';

const WARM_TEXT = {
  like: [
    'Your post resonated with someone',
    'Someone was moved by your words',
    "Your post made someone's day",
    'Someone appreciated what you shared',
  ],
  comment: [
    'Someone had thoughts about your post',
    'Your post sparked a conversation',
    'Someone wanted to add to your story',
  ],
  follow: [
    'Someone wants to hear more from you',
    "You caught someone's attention",
    'Someone joined your journey',
  ],
  mirror: ['Your mirror moment is available'],
};

function warmText(type, id) {
  const pool = WARM_TEXT[type] || ['interacted with you'];
  // Use notification id as stable seed so text doesn't change on re-render
  return pool[(id || 0) % pool.length];
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setNotifications(await api('/api/notifications'));
      } catch {} finally {
        setLoading(false);
      }
    })();
  }, []);

  const markAllRead = async () => {
    try {
      await apiRaw('/api/notifications/read', { method: 'PUT' });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch {}
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="page-container pt-20">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-[#dfe6e9]">Notifications</h1>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="btn btn-ghost text-xs">
            Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="card p-4 flex gap-3">
              <div className="skeleton w-10 h-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-3 w-48" />
                <div className="skeleton h-2 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-16">
          <BellOffIcon />
          <p className="text-[#636e72] mt-4 text-sm">No notifications yet.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <NotificationItem key={n.id} notification={n} />
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationItem({ notification: n }) {
  const isMirror = n.type === 'mirror';
  const linkTo = isMirror ? '/mirror' : n.post_id ? `/feed` : `/profile/${n.from_username}`;

  return (
    <Link
      to={linkTo}
      className={`card flex items-center gap-3 p-4 transition-colors hover:bg-white/[0.02] ${!n.read ? 'notification-unread' : ''}`}
    >
      {/* Avatar */}
      {isMirror ? (
        <div className="w-10 h-10 rounded-full bg-[#6c5ce7]/20 flex items-center justify-center flex-shrink-0">
          <MirrorSmallIcon />
        </div>
      ) : (
        <AvatarNotif src={n.from_avatar_url} name={n.from_display_name || n.from_username} />
      )}

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm text-[#dfe6e9]">
          {isMirror ? (
            <span>{warmText('mirror', n.id)}</span>
          ) : (
            <>
              <span className="font-semibold">{n.from_display_name || n.from_username}</span>
              {' — '}
              <span className="text-[#636e72] italic">{warmText(n.type, n.id)}</span>
            </>
          )}
        </p>
        <p className="text-xs text-[#636e72] mt-0.5">{formatTimeAgo(n.created_at)}</p>
      </div>

      {/* Unread dot */}
      {!n.read && <span className="notification-dot flex-shrink-0" />}
    </Link>
  );
}

function formatTimeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function BellOffIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#636e72" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mx-auto">
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      <path d="M18.63 13A17.89 17.89 0 0 1 18 8" />
      <path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14" />
      <path d="M18 8a6 6 0 0 0-9.33-5" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function AvatarNotif({ src, name = '?' }) {
  const [failed, setFailed] = React.useState(false);
  const initial = (name || '?')[0].toUpperCase();
  return src && !failed ? (
    <img src={src} alt="" className="avatar w-10 h-10 flex-shrink-0" onError={() => setFailed(true)} />
  ) : (
    <div className="w-10 h-10 rounded-full bg-[#6c5ce7]/20 flex items-center justify-center text-sm font-bold text-[#6c5ce7] flex-shrink-0">
      {initial}
    </div>
  );
}

function MirrorSmallIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6c5ce7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}
