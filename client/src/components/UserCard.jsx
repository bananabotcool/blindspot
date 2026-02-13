import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../App';
import { api } from '../api';
import Avatar from './Avatar';
import BlindSpot from './BlindSpot';

/**
 * UserCard — reusable user display for followers list, search, etc.
 */
export default function UserCard({ userdata }) {
  const { user: currentUser } = useAuth();
  const [isFollowing, setIsFollowing] = useState(userdata.is_following || false);
  const [loading, setLoading] = useState(false);

  const isSelf = currentUser?.username === userdata.username;

  const handleFollow = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (loading) return;
    setLoading(true);
    try {
      const data = await api(`/api/users/${userdata.username}/follow`, { method: 'POST' });
      setIsFollowing(data.following);
    } catch {} finally {
      setLoading(false);
    }
  };

  return (
    <Link
      to={`/profile/${userdata.username}`}
      className="card flex items-center gap-4 p-4 hover:bg-white/[0.02] transition-colors"
    >
      {/* Avatar */}
      <Avatar src={userdata.avatar_url} name={userdata.display_name || userdata.username} size="md" />

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm text-[#dfe6e9] truncate">{userdata.display_name || userdata.username}</p>
        <p className="text-xs text-[#636e72]">@{userdata.username}</p>
        <div className="mt-1 text-xs text-[#636e72]">
          {isSelf ? (
            <span className="inline-flex items-center gap-1">
              <BlindSpot size="sm" /> followers
            </span>
          ) : (
            userdata.follower_count != null && (
              <span>{userdata.follower_count} followers</span>
            )
          )}
        </div>
      </div>

      {/* Follow button */}
      {!isSelf && (
        <button
          onClick={handleFollow}
          disabled={loading}
          className={`btn text-xs px-3 py-1.5 ${isFollowing ? 'btn-ghost border border-[#636e72]/30' : 'btn-primary'}`}
        >
          {isFollowing ? 'Following' : 'Follow'}
        </button>
      )}
    </Link>
  );
}
