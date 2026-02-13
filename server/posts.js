const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db, getPostLikeCount, getPostCommentCount, hasUserLiked } = require('./db');
const { requireAuth, blindSpotFilter, sanitize } = require('./middleware');
const { createNotification } = require('./notifications');

// ── Multer config for post images ───────────────────────────────────
const uploadsDir = path.join(__dirname, '..', 'uploads', 'posts');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `post-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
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

// ── Helper: enrich a raw post row with stats ────────────────────────
function enrichPost(post, currentUserId) {
  defaultAvatar(post);
  post.like_count = getPostLikeCount(post.id);
  post.comment_count = getPostCommentCount(post.id);
  post.liked_by_me = hasUserLiked(currentUserId, post.id);
  return blindSpotFilter(post, currentUserId);
}

// ── GET /api/posts/feed — paginated feed with discover fallback ─────
router.get('/feed', requireAuth, (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
  const offset = (page - 1) * limit;
  const userId = req.session.userId;

  // Check if user follows anyone
  const followCount = db.prepare(
    'SELECT COUNT(*) AS count FROM follows WHERE follower_id = ?'
  ).get(userId).count;

  let posts;
  let total;
  let discover = false;

  if (followCount > 0) {
    posts = db.prepare(`
      SELECT p.id, p.user_id, p.content, p.image_url, p.created_at,
             u.username, u.display_name, u.avatar_url
      FROM posts p
      JOIN users u ON u.id = p.user_id
      WHERE p.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(userId, limit, offset);

    total = db.prepare(
      'SELECT COUNT(*) AS count FROM posts WHERE user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)'
    ).get(userId).count;
  }

  // Fallback to discover/trending if no follows or empty result
  if (!posts || posts.length === 0) {
    discover = true;
    posts = db.prepare(`
      SELECT p.id, p.user_id, p.content, p.image_url, p.created_at,
             u.username, u.display_name, u.avatar_url,
             (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS _sort_likes,
             (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS _sort_comments
      FROM posts p
      JOIN users u ON u.id = p.user_id
      ORDER BY (_sort_likes + _sort_comments) DESC, p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(limit, offset);

    // Strip sort columns (enrichPost will add real counts via blind spot filter)
    posts.forEach(p => { delete p._sort_likes; delete p._sort_comments; });

    total = db.prepare('SELECT COUNT(*) AS count FROM posts').get().count;
  }

  res.json({
    posts: posts.map(p => enrichPost(p, userId)),
    total, page, limit, discover,
  });
});

// ── GET /api/posts/:id — single post with stats ────────────────────
router.get('/:id', requireAuth, (req, res) => {
  const postId = parseInt(req.params.id);
  if (isNaN(postId)) return res.status(400).json({ error: 'Invalid post ID' });

  const post = db.prepare(`
    SELECT p.id, p.user_id, p.content, p.image_url, p.created_at,
           u.username, u.display_name, u.avatar_url
    FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.id = ?
  `).get(postId);

  if (!post) return res.status(404).json({ error: 'Post not found' });

  res.json(enrichPost(post, req.session.userId));
});

// ── POST /api/posts — create post ──────────────────────────────────
router.post('/', requireAuth, upload.single('image'), (req, res) => {
  const content = sanitize((req.body.content || '').trim());
  if (!content) return res.status(400).json({ error: 'Content is required' });
  if (content.length > 500) return res.status(400).json({ error: 'Content must be 500 characters or less' });

  const imageUrl = req.file ? `/uploads/posts/${req.file.filename}` : null;

  const result = db.prepare(`
    INSERT INTO posts (user_id, content, image_url, created_at)
    VALUES (?, ?, ?, datetime('now'))
  `).run(req.session.userId, content, imageUrl);

  const post = db.prepare(`
    SELECT p.*, u.username, u.display_name, u.avatar_url
    FROM posts p JOIN users u ON u.id = p.user_id
    WHERE p.id = ?
  `).get(result.lastInsertRowid);

  post.like_count = 0;
  post.comment_count = 0;
  post.liked_by_me = false;

  // Broadcast to everyone (each client's blind spot is handled client-side for WS)
  req.app.get('broadcast')('new_post', post, req.session.userId);

  res.status(201).json(blindSpotFilter(post, req.session.userId));
});

// ── DELETE /api/posts/:id — delete own post ─────────────────────────
router.delete('/:id', requireAuth, (req, res) => {
  const postId = parseInt(req.params.id);
  if (isNaN(postId)) return res.status(400).json({ error: 'Invalid post ID' });

  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.user_id !== req.session.userId) return res.status(403).json({ error: 'Not your post' });

  db.prepare('DELETE FROM likes WHERE post_id = ?').run(postId);
  db.prepare('DELETE FROM comments WHERE post_id = ?').run(postId);
  db.prepare('DELETE FROM notifications WHERE post_id = ?').run(postId);
  db.prepare('DELETE FROM posts WHERE id = ?').run(postId);

  req.app.get('broadcast')('delete_post', { id: postId });

  res.json({ success: true });
});

// ── POST /api/posts/:id/like — toggle like ──────────────────────────
router.post('/:id/like', requireAuth, (req, res) => {
  const postId = parseInt(req.params.id);
  if (isNaN(postId)) return res.status(400).json({ error: 'Invalid post ID' });

  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const existing = db.prepare(
    'SELECT id FROM likes WHERE user_id = ? AND post_id = ?'
  ).get(req.session.userId, postId);

  let liked;
  if (existing) {
    db.prepare('DELETE FROM likes WHERE id = ?').run(existing.id);
    liked = false;
  } else {
    db.prepare(`
      INSERT INTO likes (user_id, post_id, created_at) VALUES (?, ?, datetime('now'))
    `).run(req.session.userId, postId);
    liked = true;
    createNotification(post.user_id, 'like', req.session.userId, postId);
  }

  const count = getPostLikeCount(postId);

  // Blind spot: null if own post
  res.json({
    liked,
    like_count: post.user_id === req.session.userId ? null : count,
  });
});

// ── GET /api/posts/:id/likes — return count (null if own post) ──────
router.get('/:id/likes', requireAuth, (req, res) => {
  const postId = parseInt(req.params.id);
  if (isNaN(postId)) return res.status(400).json({ error: 'Invalid post ID' });

  const post = db.prepare('SELECT user_id FROM posts WHERE id = ?').get(postId);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const count = getPostLikeCount(postId);
  res.json({ like_count: post.user_id === req.session.userId ? null : count });
});

// ── POST /api/posts/:id/comments — add comment ─────────────────────
router.post('/:id/comments', requireAuth, (req, res) => {
  const postId = parseInt(req.params.id);
  if (isNaN(postId)) return res.status(400).json({ error: 'Invalid post ID' });

  const content = sanitize((req.body.content || '').trim());
  if (!content) return res.status(400).json({ error: 'Content is required' });
  if (content.length > 300) return res.status(400).json({ error: 'Comment must be 300 characters or less' });

  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const result = db.prepare(`
    INSERT INTO comments (user_id, post_id, content, created_at)
    VALUES (?, ?, ?, datetime('now'))
  `).run(req.session.userId, postId, content);

  createNotification(post.user_id, 'comment', req.session.userId, postId);

  const comment = db.prepare(`
    SELECT c.*, u.username, u.display_name, u.avatar_url
    FROM comments c JOIN users u ON u.id = c.user_id
    WHERE c.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json(defaultAvatar(comment));
});

// ── GET /api/posts/:id/comments — list comments with user info ──────
router.get('/:id/comments', requireAuth, (req, res) => {
  const postId = parseInt(req.params.id);
  if (isNaN(postId)) return res.status(400).json({ error: 'Invalid post ID' });

  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
  const offset = (page - 1) * limit;

  const comments = db.prepare(`
    SELECT c.id, c.content, c.created_at, c.user_id,
           u.username, u.display_name, u.avatar_url
    FROM comments c
    JOIN users u ON u.id = c.user_id
    WHERE c.post_id = ?
    ORDER BY c.created_at ASC
    LIMIT ? OFFSET ?
  `).all(postId, limit, offset);

  const total = db.prepare(
    'SELECT COUNT(*) AS count FROM comments WHERE post_id = ?'
  ).get(postId).count;

  res.json({ comments: comments.map(defaultAvatar), total, page, limit });
});

module.exports = router;
