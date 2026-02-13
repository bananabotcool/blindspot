const express = require('express');
const router = express.Router();
const { db, getUser } = require('./db');
const { requireAuth } = require('./middleware');

// ── Helper — exported for use by posts.js and users.js ──────────────
function createNotification(userId, type, fromUserId, postId = null) {
  if (userId === fromUserId) return; // Don't notify yourself
  db.prepare(`
    INSERT INTO notifications (user_id, type, from_user_id, post_id, read, created_at)
    VALUES (?, ?, ?, ?, 0, datetime('now'))
  `).run(userId, type, fromUserId, postId);
}

// ── GET /api/notifications — list for current user, newest first ────
router.get('/', requireAuth, (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
  const offset = (page - 1) * limit;

  const notifications = db.prepare(`
    SELECT
      n.id, n.type, n.post_id, n.read, n.created_at,
      u.display_name AS from_display_name,
      u.username AS from_username,
      u.avatar_url AS from_avatar_url
    FROM notifications n
    LEFT JOIN users u ON u.id = n.from_user_id
    WHERE n.user_id = ?
    ORDER BY n.created_at DESC
    LIMIT ? OFFSET ?
  `).all(req.session.userId, limit, offset);

  // Vague messages — no counts
  const items = notifications.map(n => {
    let message;
    switch (n.type) {
      case 'like':    message = 'Someone liked your post'; break;
      case 'comment': message = 'Someone commented on your post'; break;
      case 'follow':  message = 'Someone followed you'; break;
      case 'mirror':  message = 'Your Mirror Moment is available'; break;
      default:        message = 'You have a new notification';
    }
    return {
      id: n.id,
      type: n.type,
      message,
      from_user: n.from_display_name ? {
        display_name: n.from_display_name,
        username: n.from_username,
        avatar_url: n.from_avatar_url || `https://api.dicebear.com/7.x/thumbs/svg?seed=${encodeURIComponent(n.from_username)}`,
      } : null,
      post_id: n.post_id,
      read: !!n.read,
      created_at: n.created_at,
    };
  });

  const total = db.prepare(
    'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ?'
  ).get(req.session.userId).count;

  const unread = db.prepare(
    'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read = 0'
  ).get(req.session.userId).count;

  res.json({ notifications: items, total, unread, page, limit });
});

// ── PUT /api/notifications/read — mark all as read ──────────────────
router.put('/read', requireAuth, (req, res) => {
  db.prepare(
    'UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0'
  ).run(req.session.userId);
  res.json({ success: true });
});

module.exports = router;
module.exports.createNotification = createNotification;
