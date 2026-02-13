const express = require('express');
const session = require('express-session');
const cors = require('cors');
const http = require('http');
const { WebSocketServer } = require('ws');
const path = require('path');
const { init: initDB } = require('./db');

// Initialize database
initDB();

const app = express();
const server = http.createServer(app);

// --- Middleware ---
app.use(cors({
  origin: 'http://localhost:5173',   // Vite dev server
  credentials: true,
}));
app.use(express.json());

const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET || 'blindspot-dev-secret-change-in-prod',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 7 * 24 * 60 * 60 * 1000,  // 7 days
    httpOnly: true,
    sameSite: 'lax',
  },
});
app.use(sessionMiddleware);

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// --- Routes ---
app.use('/api/auth', require('./auth'));

// These routes are built by Coder 2 — mount when available:
try { app.use('/api/posts', require('./posts')); } catch {}
try { app.use('/api/users', require('./users')); } catch {}
try { app.use('/api/mirror', require('./mirror')); } catch {}
try { app.use('/api/notifications', require('./notifications')); } catch {}

// Serve client build in production
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) next();
  });
});

// --- WebSocket ---
const wss = new WebSocketServer({ server });

// Share session with WS connections
wss.on('connection', (ws, req) => {
  // Parse session from upgrade request
  sessionMiddleware(req, {}, () => {
    ws.userId = req.session?.userId || null;
  });

  ws.on('error', (err) => console.error('WS error:', err));
});

/**
 * Broadcast a message to all connected WebSocket clients.
 * @param {string} type - Event type (e.g. 'new_post', 'new_like')
 * @param {object} payload - Data to send
 * @param {number|null} excludeUserId - Optional user to exclude from broadcast
 */
function broadcast(type, payload, excludeUserId = null) {
  const msg = JSON.stringify({ type, payload });
  wss.clients.forEach((client) => {
    if (client.readyState === 1 && client.userId !== excludeUserId) {
      client.send(msg);
    }
  });
}

// Expose broadcast via app for route files (avoids circular require)
app.set('broadcast', broadcast);

// --- Start ---
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Blind Spot server running on http://localhost:${PORT}`);
});

// Export for other modules
module.exports = { app, broadcast };
