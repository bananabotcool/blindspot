import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../App';
import { api } from '../api';
import Avatar from './Avatar';
import BlindSpot from './BlindSpot';

/**
 * PostCard — reusable post display.
 * Hides like/comment counts on posts authored by current user (blind spot logic).
 */
export default function PostCard({ post, onLike }) {
  const { user: currentUser } = useAuth();
  const [liked, setLiked] = useState(post.liked_by_me || false);
  const [likeCount, setLikeCount] = useState(post.like_count || 0);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [heartPop, setHeartPop] = useState(false);

  const isMine = currentUser?.id === post.user_id;

  const handleLike = async () => {
    try {
      const data = await api(`/api/posts/${post.id}/like`, { method: 'POST' });
      setLiked(data.liked);
      setLikeCount(data.like_count);
      setHeartPop(true);
      setTimeout(() => setHeartPop(false), 300);
      onLike?.();
    } catch {}
  };

  const toggleComments = async () => {
    if (!showComments) {
      try {
        setComments(await api(`/api/posts/${post.id}/comments`));
      } catch {}
    }
    setShowComments(!showComments);
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || commentLoading) return;
    setCommentLoading(true);
    try {
      const newComment = await api(`/api/posts/${post.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: commentText }),
      });
      setComments((prev) => [...prev, newComment]);
      setCommentText('');
    } catch {} finally {
      setCommentLoading(false);
    }
  };

  const timeAgo = formatTimeAgo(post.created_at);

  return (
    <article className="card p-5">
      {/* Header: author info */}
      <div className="flex items-center gap-3 mb-3">
        <Link to={`/profile/${post.username}`}>
          <Avatar src={post.avatar_url} name={post.display_name || post.username} size="md" />
        </Link>
        <div className="flex-1 min-w-0">
          <Link to={`/profile/${post.username}`} className="font-semibold text-sm text-[#dfe6e9] hover:text-[#6c5ce7] transition-colors">
            {post.display_name || post.username}
          </Link>
          <p className="text-xs text-[#636e72]">@{post.username} &middot; {timeAgo}</p>
        </div>
      </div>

      {/* Content */}
      <p className="text-[#dfe6e9] text-sm leading-relaxed whitespace-pre-wrap mb-3">{post.content}</p>

      {/* Image */}
      {post.image_url && (
        <div className="mb-3 rounded-xl overflow-hidden">
          <img src={post.image_url} alt="" className="w-full max-h-96 object-cover" loading="lazy" />
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-6 pt-2 border-t border-white/5">
        {/* Like */}
        <button onClick={handleLike} className="flex items-center gap-2 text-sm group transition-colors">
          <span className={heartPop ? 'heart-pop' : ''}>
            <HeartIcon filled={liked} />
          </span>
          {isMine ? <BlindSpot size="sm" /> : (
            <span className={`${liked ? 'text-[#fd79a8]' : 'text-[#636e72] group-hover:text-[#fd79a8]'} transition-colors`}>
              {likeCount}
            </span>
          )}
        </button>

        {/* Comment */}
        <button onClick={toggleComments} className="flex items-center gap-2 text-sm group transition-colors">
          <CommentIcon />
          {isMine ? <BlindSpot size="sm" /> : (
            <span className="text-[#636e72] group-hover:text-[#00cec9] transition-colors">
              {post.comment_count || 0}
            </span>
          )}
        </button>
      </div>

      {/* Comments section */}
      {showComments && (
        <div className="mt-4 pt-3 border-t border-white/5 space-y-3">
          {comments.length === 0 && (
            <p className="text-[#636e72] text-xs text-center py-2">No comments yet. Be the first to share your thoughts.</p>
          )}
          {comments.map((c) => (
            <div key={c.id} className="flex gap-2">
              <Link to={`/profile/${c.username}`}>
                <Avatar src={c.avatar_url} name={c.display_name || c.username} size="sm" className="mt-0.5" />
              </Link>
              <div className="flex-1 bg-[#0a0a0f] rounded-lg p-2.5">
                <Link to={`/profile/${c.username}`} className="text-xs font-semibold text-[#dfe6e9] hover:text-[#6c5ce7]">
                  {c.display_name || c.username}
                </Link>
                <p className="text-xs text-[#dfe6e9]/80 mt-0.5">{c.content}</p>
              </div>
            </div>
          ))}
          <form onSubmit={submitComment} className="flex gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
              maxLength={300}
              className="input text-xs py-2"
            />
            <button type="submit" disabled={commentLoading || !commentText.trim()} className="btn btn-primary text-xs px-3 py-2">
              Post
            </button>
          </form>
        </div>
      )}
    </article>
  );
}

/* ===== Icons ===== */
function HeartIcon({ filled }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? '#fd79a8' : 'none'} stroke={filled ? '#fd79a8' : '#636e72'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function CommentIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#636e72" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:stroke-[#00cec9] transition-colors">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

/* ===== Helpers ===== */
function formatTimeAgo(dateStr) {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return new Date(dateStr).toLocaleDateString();
}
