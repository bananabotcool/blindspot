import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../App';
import { api } from '../api';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import BlindSpot from '../components/BlindSpot';

export default function Profile() {
  const { username } = useParams();
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const isSelf = currentUser?.username === username;

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api(`/api/users/${username}`).catch(() => null),
      api(`/api/users/${username}/posts`).catch(() => []),
    ]).then(([profileData, postsData]) => {
      setProfile(profileData);
      setPosts(Array.isArray(postsData) ? postsData : []);
      setIsFollowing(profileData?.is_following || false);
    }).finally(() => setLoading(false));
  }, [username]);

  const handleFollow = async () => {
    if (followLoading) return;
    setFollowLoading(true);
    try {
      const data = await api(`/api/users/${username}/follow`, { method: 'POST' });
      setIsFollowing(data.following);
      if (profile) {
          setProfile(prev => ({
            ...prev,
            follower_count: data.following
              ? (prev.follower_count || 0) + 1
              : Math.max((prev.follower_count || 1) - 1, 0),
          }));
        }
    } catch {} finally {
      setFollowLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container pt-20">
        <div className="card p-8 space-y-4">
          <div className="flex items-center gap-6">
            <div className="skeleton w-28 h-28 rounded-full" />
            <div className="space-y-3 flex-1">
              <div className="skeleton h-5 w-40" />
              <div className="skeleton h-3 w-24" />
              <div className="skeleton h-3 w-60" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="page-container pt-20 text-center py-20">
        <p className="text-[#636e72]">User not found.</p>
      </div>
    );
  }

  return (
    <div className="page-container pt-20">
      {/* Profile card */}
      <div className="card p-8 mb-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          {/* Avatar */}
          <Avatar src={profile.avatar_url} name={profile.display_name || profile.username} size="xl" />

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-[#dfe6e9]">{profile.display_name || profile.username}</h1>
              {!isSelf && (
                <button
                  onClick={handleFollow}
                  disabled={followLoading}
                  className={`btn text-sm ${isFollowing ? 'btn-ghost border border-[#636e72]/30' : 'btn-primary'}`}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
              )}
              {isSelf && (
                <Link to="/settings" className="btn btn-secondary text-sm">Edit profile</Link>
              )}
            </div>
            <p className="text-[#636e72] text-sm mb-3">@{profile.username}</p>
            {profile.bio && <p className="text-[#dfe6e9]/80 text-sm mb-4">{profile.bio}</p>}

            {/* Stats */}
            <div className="flex gap-6">
              <div className="text-center sm:text-left">
                <span className="text-lg font-bold text-[#dfe6e9]">
                  {isSelf ? <BlindSpot size="md" /> : (profile.follower_count ?? 0)}
                </span>
                <p className="text-xs text-[#636e72]">Followers</p>
              </div>
              <div className="text-center sm:text-left">
                <span className="text-lg font-bold text-[#dfe6e9]">{profile.following_count ?? 0}</span>
                <p className="text-xs text-[#636e72]">Following</p>
              </div>
              <div className="text-center sm:text-left">
                <span className="text-lg font-bold text-[#dfe6e9]">
                  {isSelf ? <BlindSpot size="md" /> : (profile.post_count ?? posts.length)}
                </span>
                <p className="text-xs text-[#636e72]">Posts</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Posts */}
      <h2 className="text-lg font-semibold text-[#dfe6e9] mb-4">
        {isSelf ? 'Your posts' : `Posts by ${profile.display_name || profile.username}`}
      </h2>
      <div className="space-y-4">
        {posts.length === 0 ? (
          <p className="text-[#636e72] text-sm text-center py-8">No posts yet.</p>
        ) : (
          posts.map(post => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </div>
  );
}
