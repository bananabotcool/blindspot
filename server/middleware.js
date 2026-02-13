/**
 * Authentication and Blind Spot middleware.
 */

function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

/**
 * Core mechanic: strip stats when a user views their own content.
 * 
 * Accepts a single object or an array.
 * Fields nulled when data belongs to requestingUserId:
 *   like_count, comment_count, follower_count
 * 
 * Returns a new object/array (does not mutate originals).
 */
function blindSpotFilter(data, requestingUserId, ownerField = 'user_id') {
  if (data == null) return data;
  if (Array.isArray(data)) {
    return data.map(item => blindSpotFilter(item, requestingUserId, ownerField));
  }

  const out = { ...data };
  const isOwn = out[ownerField] === requestingUserId;

  if (isOwn) {
    if ('like_count' in out) out.like_count = null;
    if ('comment_count' in out) out.comment_count = null;
    if ('follower_count' in out) out.follower_count = null;
    out.blind_spot = true;
  } else {
    out.blind_spot = false;
  }

  return out;
}

/**
 * Escape HTML to prevent XSS in user-generated content.
 */
function sanitize(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

module.exports = { requireAuth, blindSpotFilter, sanitize };
