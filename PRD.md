# Blind Spot — Product Requirements Document

## Overview
**Blind Spot** is a social media platform where you can see everyone else's posts, profiles, and engagement — but you can NEVER see your own stats. No follower counts, no like counts on your posts, no analytics. Once a month you get a 60-second "mirror moment" — a brief glimpse of your own profile.

**Tagline:** "Post without the pressure."

**Deadline:** Feb 13, 2026 — 10:00 PM UTC (4:00 PM CST)

---

## Core Mechanic
- Users see everyone else's posts, likes, comments, follower counts
- Users CANNOT see their own: follower count, like counts on their posts, view counts, any engagement metrics
- Monthly "Mirror Moment": 60-second window where you can see your own full profile with all stats
- Mirror Moment is scheduled (first of each month) and creates anticipation/viral content

---

## Tech Stack
- **Frontend:** React + Vite + Tailwind CSS
- **Backend:** Node.js + Express
- **Database:** SQLite (via better-sqlite3) for MVP — easy to deploy, no setup needed
- **Auth:** Session-based with bcrypt password hashing
- **Real-time:** WebSocket for live feed updates
- **File uploads:** Multer for avatar/image uploads
- **Deployment:** Single server, port 3000

---

## Database Schema

### users
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | Auto-increment |
| username | TEXT UNIQUE | 3-20 chars, alphanumeric + underscore |
| email | TEXT UNIQUE | |
| password_hash | TEXT | bcrypt |
| display_name | TEXT | |
| bio | TEXT | Max 160 chars |
| avatar_url | TEXT | Path to uploaded avatar |
| created_at | DATETIME | |
| last_mirror_at | DATETIME | Last mirror moment used |
| mirror_available | BOOLEAN | Reset monthly |

### posts
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| user_id | INTEGER FK | |
| content | TEXT | Max 500 chars |
| image_url | TEXT | Optional image |
| created_at | DATETIME | |

### likes
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| user_id | INTEGER FK | Who liked |
| post_id | INTEGER FK | Which post |
| created_at | DATETIME | |
| UNIQUE(user_id, post_id) | | No double likes |

### comments
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| user_id | INTEGER FK | |
| post_id | INTEGER FK | |
| content | TEXT | Max 300 chars |
| created_at | DATETIME | |

### follows
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| follower_id | INTEGER FK | Who follows |
| following_id | INTEGER FK | Who is followed |
| created_at | DATETIME | |
| UNIQUE(follower_id, following_id) | | |

### notifications
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| user_id | INTEGER FK | Recipient |
| type | TEXT | 'like', 'comment', 'follow', 'mirror' |
| from_user_id | INTEGER FK | Who triggered it |
| post_id | INTEGER FK | Optional |
| read | BOOLEAN | |
| created_at | DATETIME | |

---

## API Endpoints

### Auth
- `POST /api/auth/register` — Create account
- `POST /api/auth/login` — Login
- `POST /api/auth/logout` — Logout
- `GET /api/auth/me` — Current user (WITHOUT own stats)

### Posts
- `GET /api/posts/feed` — Paginated feed (all posts from followed users + discover)
- `POST /api/posts` — Create post
- `DELETE /api/posts/:id` — Delete own post
- `GET /api/posts/:id` — Get single post (likes hidden if own post)

### Likes
- `POST /api/posts/:id/like` — Toggle like
- `GET /api/posts/:id/likes` — Get like count (returns 0/hidden if requesting user is the author)

### Comments
- `POST /api/posts/:id/comments` — Add comment
- `GET /api/posts/:id/comments` — List comments

### Users/Profiles
- `GET /api/users/:username` — Get profile
  - If viewing OWN profile: hide follower count, hide like counts on posts, show "Blind Spot" overlay
  - If viewing OTHER profile: show everything
- `GET /api/users/:username/posts` — User's posts (stats hidden if own)
- `PUT /api/users/me` — Update own profile (name, bio, avatar)

### Follow
- `POST /api/users/:username/follow` — Toggle follow
- `GET /api/users/:username/followers` — List (count hidden if own)
- `GET /api/users/:username/following` — List

### Mirror Moment
- `GET /api/mirror/status` — Check if mirror is available
- `POST /api/mirror/activate` — Start 60-second mirror (returns full stats)
- `GET /api/mirror/data` — Get own stats during active mirror window

### Notifications
- `GET /api/notifications` — List notifications (type-only, e.g. "someone liked your post" but NOT how many)
- `PUT /api/notifications/read` — Mark all read

---

## Pages / Frontend Routes

### / — Landing/Marketing Page
- Hero section with tagline
- How it works explanation
- CTA to sign up

### /feed — Main Feed
- Posts from followed users + trending discover section
- Each post shows: author avatar, name, content, like count, comment count, timestamp
- **EXCEPT** if the post is by the current user: like count shows "💀" or blurred, comment count hidden
- Like and comment buttons work normally

### /profile/:username — Profile Page
- **Viewing others:** Full profile with follower count, following count, all post stats visible
- **Viewing self:** Profile info visible, but follower count shows "???", post stats show "Blind Spot 🙈"
- Edit profile button (own profile only)

### /compose — Create Post
- Text input (500 char limit)
- Optional image upload
- Post button

### /mirror — Mirror Moment
- If available: Big button "Activate Mirror Moment (60 seconds)"
- On activation: Countdown timer, full stats revealed
- After 60s: Stats go dark again, "See you next month"
- If not available: Shows countdown to next mirror moment

### /notifications — Notifications
- "Someone followed you" (but not your total count)
- "Someone liked your post" (but not how many likes)
- "Someone commented on your post"

### /settings — User Settings
- Edit display name, bio, avatar
- Change password
- Delete account

### /login, /register — Auth Pages

---

## Design Direction
- **Dark mode default** (like the BananaBot Studios site)
- **Color palette:**
  - Background: #0a0a0f (near black)
  - Cards: #14141f
  - Accent: #6c5ce7 (purple — mysterious, "blind" theme)
  - Secondary: #00cec9 (teal)
  - Danger/CTA: #fd79a8 (pink)
  - Text: #dfe6e9
  - Muted: #636e72
- **Font:** Inter
- **Blind Spot visual treatment:** When stats are hidden, show a stylized blur/glitch effect with "🙈" or a custom blind spot icon
- **Mirror Moment:** Dramatic reveal animation — screen cracks/shatters to reveal stats, 60-second countdown ring
- **NO EMOJI in the actual UI** — use SVG icons, the blind spot icon, etc.
- Clean, modern, minimal — think Threads meets a mystery game

---

## File Structure
```
blindspot/
├── PRD.md
├── package.json
├── server/
│   ├── index.js          (Express server + WebSocket)
│   ├── db.js             (SQLite setup + migrations)
│   ├── auth.js           (Auth routes + middleware)
│   ├── posts.js          (Post routes)
│   ├── users.js          (User/profile routes)
│   ├── mirror.js         (Mirror moment routes)
│   ├── notifications.js  (Notification routes)
│   └── middleware.js      (Auth check, blind spot filter)
├── client/
│   ├── index.html
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── pages/
│   │   │   ├── Landing.jsx
│   │   │   ├── Feed.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Compose.jsx
│   │   │   ├── Mirror.jsx
│   │   │   ├── Notifications.jsx
│   │   │   ├── Settings.jsx
│   │   │   ├── Login.jsx
│   │   │   └── Register.jsx
│   │   ├── components/
│   │   │   ├── PostCard.jsx
│   │   │   ├── BlindSpot.jsx    (blur/hidden stat component)
│   │   │   ├── MirrorTimer.jsx
│   │   │   ├── Navbar.jsx
│   │   │   └── UserCard.jsx
│   │   └── index.css
│   ├── vite.config.js
│   └── package.json
├── uploads/               (avatars + post images)
└── blindspot.db           (SQLite database)
```

---

## Task Assignment

### Code Manager distributes:
- **Coder 1:** server/index.js, server/db.js, server/auth.js, server/middleware.js, package.json
- **Coder 2:** server/posts.js, server/users.js, server/mirror.js, server/notifications.js
- **Coder 3:** client setup, App.jsx, routing, Landing.jsx, Login.jsx, Register.jsx, Settings.jsx
- **UX Coder:** Feed.jsx, Profile.jsx, Compose.jsx, Mirror.jsx, Notifications.jsx, all components (PostCard, BlindSpot, MirrorTimer, Navbar, UserCard), index.css

### Review pipeline:
- Coder 1 + Coder 2 → Reviewer 1
- Coder 3 + UX Coder → Reviewer 2
- Reviewers report to CEO
- UX Coder does final integration + consistency pass

---

## Success Criteria
- User can register, login, logout
- User can create posts with text (and optionally images)
- Feed shows posts from followed users with full stats
- Own posts show blurred/hidden stats ("Blind Spot" treatment)
- Profiles show full stats for others, hidden for self
- Mirror Moment activates and reveals stats for 60 seconds
- Follow/unfollow works
- Like/unlike works
- Comments work
- Notifications work (vague — "someone liked" not "5 people liked")
- Responsive design, dark mode, polished UI
- Production-ready: proper error handling, input validation, XSS prevention
