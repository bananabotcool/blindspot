const express = require('express');
const router = express.Router();
const { db, getFollowerCount, getFollowingCount } = require('./db');
const { requireAuth } = require('./middleware');

const MIRROR_WINDOW_SECONDS = 60;

// ── Helper: check if last_mirror_at is in a previous calendar month ─
function isMirrorReset(lastMirrorAt) {
  if (!lastMirrorAt) return true;
  const last = new Date(lastMirrorAt);
  const now = new Date();
  return last.getUTCFullYear() < now.getUTCFullYear() ||
         last.getUTCMonth() < now.getUTCMonth();
}

// ── Helper: next month's first day ──────────────────────────────────
function getNextMirrorDate() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
}

// ── Helper: gather full unfiltered stats ────────────────────────────
function getFullStats(userId) {
  const user = db.prepare(`
    SELECT id, username, display_name, bio, avatar_url, created_at
    FROM users WHERE id = ?
  `).get(userId);

  const postCount = db.prepare(
    'SELECT COUNT(*) AS count FROM posts WHERE user_id = ?'
  ).get(userId).count;

  const totalLikes = db.prepare(`
    SELECT COUNT(*) AS count FROM likes l
    JOIN posts p ON p.id = l.post_id
    WHERE p.user_id = ?
  `).get(userId).count;

  const totalComments = db.prepare(`
    SELECT COUNT(*) AS count FROM comments c
    JOIN posts p ON p.id = c.post_id
    WHERE p.user_id = ?
  `).get(userId).count;

  const topPost = db.prepare(`
    SELECT p.id, p.content, p.created_at,
           (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS like_count,
           (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count
    FROM posts p
    WHERE p.user_id = ?
    ORDER BY like_count DESC
    LIMIT 1
  `).get(userId);

  return {
    ...user,
    follower_count: getFollowerCount(userId),
    following_count: getFollowingCount(userId),
    post_count: postCount,
    total_likes: totalLikes,
    total_comments: totalComments,
    top_post: topPost || null,
  };
}

// ── Helper: ensure mirror resets if new month ───────────────────────
function ensureMirrorReset(userId, user) {
  let available = !!user.mirror_available;
  if (!available && isMirrorReset(user.last_mirror_at)) {
    db.prepare('UPDATE users SET mirror_available = 1 WHERE id = ?').run(userId);
    available = true;
  }
  return available;
}

// ── GET /api/mirror/status ──────────────────────────────────────────
router.get('/status', requireAuth, (req, res) => {
  const user = db.prepare(
    'SELECT last_mirror_at, mirror_available FROM users WHERE id = ?'
  ).get(req.session.userId);

  const available = ensureMirrorReset(req.session.userId, user);

  let active = false;
  let secondsRemaining = 0;
  if (user.last_mirror_at) {
    const elapsed = (Date.now() - new Date(user.last_mirror_at).getTime()) / 1000;
    if (elapsed < MIRROR_WINDOW_SECONDS) {
      active = true;
      secondsRemaining = Math.ceil(MIRROR_WINDOW_SECONDS - elapsed);
    }
  }

  res.json({
    available,
    active,
    seconds_remaining: active ? secondsRemaining : 0,
    next_available: available ? null : getNextMirrorDate().toISOString(),
  });
});

// ── POST /api/mirror/activate ───────────────────────────────────────
router.post('/activate', requireAuth, (req, res) => {
  const user = db.prepare(
    'SELECT last_mirror_at, mirror_available FROM users WHERE id = ?'
  ).get(req.session.userId);

  const available = ensureMirrorReset(req.session.userId, user);

  if (!available) {
    return res.status(403).json({
      error: 'Mirror moment not available yet',
      next_available: getNextMirrorDate().toISOString(),
    });
  }

  const now = new Date().toISOString().replace('T', ' ').replace('Z', '');
  db.prepare(
    'UPDATE users SET last_mirror_at = ?, mirror_available = 0 WHERE id = ?'
  ).run(now, req.session.userId);

  res.json({
    stats: getFullStats(req.session.userId),
    seconds_remaining: MIRROR_WINDOW_SECONDS,
    expires_at: new Date(Date.now() + MIRROR_WINDOW_SECONDS * 1000).toISOString(),
  });
});

// ── GET /api/mirror/data ────────────────────────────────────────────
router.get('/data', requireAuth, (req, res) => {
  const user = db.prepare(
    'SELECT last_mirror_at FROM users WHERE id = ?'
  ).get(req.session.userId);

  if (!user.last_mirror_at) {
    return res.status(403).json({ error: 'No mirror moment activated' });
  }

  const elapsed = (Date.now() - new Date(user.last_mirror_at).getTime()) / 1000;
  if (elapsed > MIRROR_WINDOW_SECONDS) {
    return res.status(403).json({
      error: 'Mirror moment expired',
      next_available: getNextMirrorDate().toISOString(),
    });
  }

  res.json({
    stats: getFullStats(req.session.userId),
    seconds_remaining: Math.ceil(MIRROR_WINDOW_SECONDS - elapsed),
  });
});

module.exports = router;
