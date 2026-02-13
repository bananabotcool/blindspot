const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db, getUserByUsername, getFollowerCount, getFollowingCount, getPostLikeCount, getPostCommentCount, hasUserLiked, isFollowing: isUserFollowing } = require('./db');
const { requireAuth, blindSpotFilter, sanitize } = require('./middleware');
const { createNotification } = require('./notifications');

// ── Multer config for avatars ───────────────────────────────────────
const uploadsDir = path.join(__dirname, '..', 'uploads', 'avatars');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `avatar-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    cb(null, allowed.includes(path.extname(file.originalname).toLowerCase()));
  },
});

// ── Helper: default avatar fallback ─────────────────────────────────
function defaultAvatar(row) {
  if (!row.avatar_url) row.avatar_url = `https://api.dicebear.com/7.x/thumbs/svg?seed=${encodeURIComponent(row.username)}`;
  return row;
}

// ── GET /api/users/search?q= — search by username/display_name ─────
// Defined before /:username to avoid "search" matching as a username param
router.get('/search', requireAuth, (req, res) => {
  const q = sanitize((req.query.q || '').trim());
  if (!q) return res.json({ users: [] });
  if (q.length > 50) return res.status(400).json({ error: 'Query too long' });

  const pattern = `%${q}%`;
  const users = db.prepare(`
    SELECT id, username, display_name, avatar_url, bio
    FROM users
    WHERE username LIKE ? OR display_name LIKE ?
    ORDER BY username ASC
    LIMIT 20
  `).all(pattern, pattern);

  res.json({ users: users.map(defaultAvatar) });
});

// ── PUT /api/users/me — update profile ──────────────────────────────
// Defined before /:username so "me" doesn't match as username param
router.put('/me', requireAuth, upload.single('avatar'), (req, res) => {
  const fields = [];
  const values = [];

  if (req.body.display_name !== undefined) {
    const name = sanitize(req.body.display_name.trim());
    if (name.length > 50) return res.status(400).json({ error: 'Display name must be 50 characters or less' });
    fields.push('display_name = ?');
    values.push(name);
  }

  if (req.body.bio !== undefined) {
    const bio = sanitize(req.body.bio.trim());
    if (bio.length > 160) return res.status(400).json({ error: 'Bio must be 160 characters or less' });
    fields.push('bio = ?');
    values.push(bio);
  }

  if (req.file) {
    fields.push('avatar_url = ?');
    values.push(`/uploads/avatars/${req.file.filename}`);
  }

  if (fields.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  values.push(req.session.userId);
  db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);

  const user = db.prepare(
    'SELECT id, username, display_name, bio, avatar_url FROM users WHERE id = ?'
  ).get(req.session.userId);

  res.json(defaultAvatar(user));
});

// ── GET /api/users/:username — full profile ─────────────────────────
router.get('/:username', requireAuth, (req, res) => {
  const user = getUserByUsername(req.params.username);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const isOwn = user.id === req.session.userId;

  const postCount = db.prepare(
    'SELECT COUNT(*) AS count FROM posts WHERE user_id = ?'
  ).get(user.id).count;

  const profile = {
    id: user.id,
    username: user.username,
    display_name: user.display_name,
    bio: user.bio,
    avatar_url: user.avatar_url,
    created_at: user.created_at,
    post_count: postCount,
    follower_count: getFollowerCount(user.id),
    following_count: getFollowingCount(user.id),
    is_own: isOwn,
    is_following: isOwn ? undefined : isUserFollowing(req.session.userId, user.id),
  };

  // blindSpotFilter will null out follower_count etc. if own profile
  res.json(blindSpotFilter(defaultAvatar(profile), req.session.userId, 'id'));
});

// ── GET /api/users/:username/posts — user's posts ───────────────────
router.get('/:username/posts', requireAuth, (req, res) => {
  const user = getUserByUsername(req.params.username);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
  const offset = (page - 1) * limit;

  const posts = db.prepare(`
    SELECT p.id, p.user_id, p.content, p.image_url, p.created_at,
           u.username, u.display_name, u.avatar_url
    FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.user_id = ?
    ORDER BY p.created_at DESC
    LIMIT ? OFFSET ?
  `).all(user.id, limit, offset);

  const total = db.prepare(
    'SELECT COUNT(*) AS count FROM posts WHERE user_id = ?'
  ).get(user.id).count;

  const enriched = posts.map(p => {
    p.like_count = getPostLikeCount(p.id);
    p.comment_count = getPostCommentCount(p.id);
    p.liked_by_me = hasUserLiked(req.session.userId, p.id);
    return blindSpotFilter(defaultAvatar(p), req.session.userId);
  });

  res.json({ posts: enriched, total, page, limit });
});

// ── POST /api/users/:username/follow — toggle follow ────────────────
router.post('/:username/follow', requireAuth, (req, res) => {
  const target = getUserByUsername(req.params.username);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (target.id === req.session.userId) return res.status(400).json({ error: 'Cannot follow yourself' });

  const existing = db.prepare(
    'SELECT id FROM follows WHERE follower_id = ? AND following_id = ?'
  ).get(req.session.userId, target.id);

  let following;
  if (existing) {
    db.prepare('DELETE FROM follows WHERE id = ?').run(existing.id);
    following = false;
  } else {
    db.prepare(`
      INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, datetime('now'))
    `).run(req.session.userId, target.id);
    following = true;
    createNotification(target.id, 'follow', req.session.userId);
  }

  res.json({ following });
});

// ── GET /api/users/:username/followers — list ───────────────────────
router.get('/:username/followers', requireAuth, (req, res) => {
  const user = getUserByUsername(req.params.username);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const isOwn = user.id === req.session.userId;

  const followers = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.avatar_url
    FROM follows f
    JOIN users u ON u.id = f.follower_id
    WHERE f.following_id = ?
    ORDER BY f.created_at DESC
  `).all(user.id);

  res.json({
    followers: isOwn ? [] : followers.map(defaultAvatar),
    count: isOwn ? null : followers.length,
  });
});

// ── GET /api/users/:username/following — list ───────────────────────
router.get('/:username/following', requireAuth, (req, res) => {
  const user = getUserByUsername(req.params.username);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const following = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.avatar_url
    FROM follows f
    JOIN users u ON u.id = f.following_id
    WHERE f.follower_id = ?
    ORDER BY f.created_at DESC
  `).all(user.id);

  res.json({ following: following.map(defaultAvatar), count: following.length });
});

module.exports = router;
