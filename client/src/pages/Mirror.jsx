import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import MirrorTimer from '../components/MirrorTimer';
import BlindSpot from '../components/BlindSpot';

export default function Mirror() {
  const [status, setStatus] = useState(null); // null = loading, { available, next_available, active, expires_at }
  const [stats, setStats] = useState(null);
  const [phase, setPhase] = useState('loading'); // loading | available | revealing | active | shattering | cooldown
  const [error, setError] = useState('');

  // Check mirror status
  useEffect(() => {
    (async () => {
      try {
        const data = await api('/api/mirror/status');
        setStatus(data);
        if (data.active) {
          setStats(await api('/api/mirror/data'));
          setPhase('active');
        } else if (data.available) {
          setPhase('available');
        } else {
          setPhase('cooldown');
        }
      } catch {
        setError('Failed to check mirror status');
        setPhase('cooldown');
      }
    })();
  }, []);

  const activate = async () => {
    setPhase('revealing');
    try {
      const data = await api('/api/mirror/activate', { method: 'POST' });
      setStats(data);
      setTimeout(() => setPhase('active'), 1200);
    } catch (err) {
      setError(err.message || 'Mirror activation failed');
      setPhase('cooldown');
    }
  };

  const onTimerComplete = useCallback(() => {
    setPhase('shattering');
    setTimeout(() => {
      setStats(null);
      setPhase('cooldown');
    }, 1500);
  }, []);

  const daysUntilNext = status?.next_available
    ? Math.max(0, Math.ceil((new Date(status.next_available).getTime() - Date.now()) / 86400000))
    : null;

  return (
    <div className="page-container pt-20">
      <div className="text-center">
        {/* Loading */}
        {phase === 'loading' && (
          <div className="py-20">
            <div className="skeleton w-48 h-48 rounded-full mx-auto" />
            <div className="skeleton w-40 h-4 mx-auto mt-6" />
          </div>
        )}

        {/* Available — big button */}
        {phase === 'available' && (
          <div className="py-16 fade-in-up">
            <div className="mb-8">
              <MirrorIcon />
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-[#dfe6e9] mb-3">Your Mirror Awaits</h1>
            <p className="text-[#636e72] mb-10 max-w-md mx-auto">
              For 60 seconds, the veil lifts. You'll see what everyone else sees — your true stats. Ready?
            </p>
            <button
              onClick={activate}
              className="btn btn-primary text-lg px-10 py-4 rounded-2xl pulse-glow"
              style={{ fontSize: '1.1rem' }}
            >
              Activate Mirror Moment
            </button>
          </div>
        )}

        {/* Revealing — crack animation */}
        {phase === 'revealing' && (
          <div className="py-16">
            <div className="relative inline-block">
              {/* Cracks SVG overlay */}
              <svg viewBox="0 0 400 400" className="w-64 h-64 mx-auto mirror-cracks" fill="none" stroke="#6c5ce7" strokeWidth="2">
                <line x1="200" y1="200" x2="50" y2="30" opacity="0.8" />
                <line x1="200" y1="200" x2="350" y2="60" opacity="0.6" />
                <line x1="200" y1="200" x2="380" y2="300" opacity="0.7" />
                <line x1="200" y1="200" x2="100" y2="370" opacity="0.5" />
                <line x1="200" y1="200" x2="20" y2="200" opacity="0.6" />
                <line x1="200" y1="200" x2="300" y2="380" opacity="0.4" />
                <line x1="200" y1="200" x2="160" y2="10" opacity="0.5" />
              </svg>
            </div>
            <p className="text-[#6c5ce7] font-semibold mt-4 animate-pulse">Shattering the veil...</p>
          </div>
        )}

        {/* Active — stats revealed */}
        {phase === 'active' && stats && (
          <div className="py-8">
            <div className="mirror-reveal">
              <h1 className="text-3xl font-black text-[#dfe6e9] mb-2">Mirror Moment</h1>
              <p className="text-[#636e72] text-sm mb-8">The truth, for a fleeting moment.</p>

              {/* Timer */}
              <div className="mb-10">
                <MirrorTimer
                  duration={stats.remaining_seconds || 60}
                  onComplete={onTimerComplete}
                  running={true}
                />
              </div>

              {/* Stats dashboard */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
                <StatBox label="Followers" value={stats.follower_count ?? 0} color="var(--accent)" />
                <StatBox label="Following" value={stats.following_count ?? 0} color="var(--teal)" />
                <StatBox label="Total Likes" value={stats.total_likes ?? 0} color="var(--pink)" />
                <StatBox label="Total Posts" value={stats.post_count ?? 0} color="var(--text)" />
              </div>

              {/* Top post */}
              {stats.top_post && (
                <div className="card p-6 mt-8 max-w-md mx-auto text-left">
                  <p className="text-xs text-[#636e72] uppercase tracking-wider mb-2">Your top post</p>
                  <p className="text-sm text-[#dfe6e9] mb-2">{stats.top_post.content?.slice(0, 200)}</p>
                  <p className="text-xs text-[#fd79a8]">{stats.top_post.like_count} likes</p>
                </div>
              )}

              {/* Engagement breakdown */}
              {stats.engagement && (
                <div className="card p-6 mt-4 max-w-md mx-auto">
                  <p className="text-xs text-[#636e72] uppercase tracking-wider mb-3">Engagement breakdown</p>
                  <div className="space-y-2">
                    <EngagementBar label="Likes" value={stats.engagement.likes || 0} max={stats.engagement.total || 1} color="var(--pink)" />
                    <EngagementBar label="Comments" value={stats.engagement.comments || 0} max={stats.engagement.total || 1} color="var(--teal)" />
                    <EngagementBar label="Follows" value={stats.engagement.follows || 0} max={stats.engagement.total || 1} color="var(--accent)" />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Shattering — fade out */}
        {phase === 'shattering' && (
          <div className="py-16">
            <div className="mirror-shatter">
              <h1 className="text-3xl font-black text-[#dfe6e9]">Time's up.</h1>
            </div>
          </div>
        )}

        {/* Cooldown */}
        {phase === 'cooldown' && (
          <div className="py-16 fade-in-up">
            <div className="mb-8 opacity-30">
              <MirrorIcon />
            </div>
            <h1 className="text-3xl font-black text-[#dfe6e9] mb-3">See You Next Month</h1>
            <p className="text-[#636e72] max-w-md mx-auto mb-6">
              The mirror has gone dark. Your stats are hidden once more. Keep posting — the numbers are there, you just can't see them.
            </p>
            {daysUntilNext != null && (
              <div className="card inline-block px-8 py-4">
                <p className="text-4xl font-black text-[#6c5ce7]">{daysUntilNext}</p>
                <p className="text-xs text-[#636e72] uppercase tracking-wider">days until next mirror</p>
              </div>
            )}
            {error && <p className="text-[#e74c3c] text-sm mt-4">{error}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

/* ===== Sub-components ===== */
function StatBox({ label, value, color }) {
  return (
    <div className="card p-5 text-center">
      <p className="text-3xl font-black" style={{ color }}>{value}</p>
      <p className="text-xs text-[#636e72] mt-1 uppercase tracking-wider">{label}</p>
    </div>
  );
}

function EngagementBar({ label, value, max, color }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-[#dfe6e9]">{label}</span>
        <span style={{ color }}>{value}</span>
      </div>
      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

function MirrorIcon() {
  return (
    <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#6c5ce7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mx-auto">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      <line x1="2" y1="12" x2="22" y2="12" />
    </svg>
  );
}
