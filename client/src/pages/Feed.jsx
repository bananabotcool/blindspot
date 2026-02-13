import React, { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../api';
import PostCard from '../components/PostCard';

export default function Feed() {
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [newPostsBanner, setNewPostsBanner] = useState(false);
  const [tab, setTab] = useState('feed'); // 'feed' | 'discover'
  const wsRef = useRef(null);

  const fetchPosts = useCallback(async (pageNum = 1, append = false) => {
    if (loading) return;
    setLoading(true);
    try {
      const endpoint = tab === 'discover' ? '/api/posts/feed?discover=1' : '/api/posts/feed';
      const data = await api(`${endpoint}${endpoint.includes('?') ? '&' : '?'}page=${pageNum}&limit=20`);
      const items = Array.isArray(data) ? data : data.posts || [];
      setPosts(prev => append ? [...prev, ...items] : items);
      setHasMore(items.length >= 20);
    } catch {} finally {
      setLoading(false);
    }
  }, [tab, loading]);

  // Initial load + tab change
  useEffect(() => {
    setPage(1);
    setPosts([]);
    fetchPosts(1, false);
  }, [tab]);

  // WebSocket for real-time
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'new_post') {
          setNewPostsBanner(true);
        }
      } catch {}
    };
    return () => ws.close();
  }, []);

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchPosts(nextPage, true);
  };

  const refreshFeed = () => {
    setNewPostsBanner(false);
    setPage(1);
    fetchPosts(1, false);
  };

  return (
    <div className="page-container pt-20">
      {/* New posts banner */}
      {newPostsBanner && (
        <button
          onClick={refreshFeed}
          className="new-posts-banner w-full mb-4 py-3 rounded-xl text-sm font-semibold text-center transition-all"
          style={{ background: 'var(--accent)', color: '#fff' }}
        >
          New posts available — tap to refresh
        </button>
      )}

      {/* Tab toggle */}
      <div className="flex gap-1 mb-6 p-1 bg-[#14141f] rounded-xl w-fit">
        <button
          onClick={() => setTab('feed')}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'feed' ? 'bg-[#6c5ce7] text-white' : 'text-[#636e72] hover:text-[#dfe6e9]'
          }`}
        >
          Following
        </button>
        <button
          onClick={() => setTab('discover')}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'discover' ? 'bg-[#6c5ce7] text-white' : 'text-[#636e72] hover:text-[#dfe6e9]'
          }`}
        >
          Discover
        </button>
      </div>

      {/* Posts */}
      <div className="space-y-4">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-4 mt-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="card p-5 space-y-3">
              <div className="flex gap-3">
                <div className="skeleton w-12 h-12 rounded-full" />
                <div className="space-y-2 flex-1">
                  <div className="skeleton h-3 w-32" />
                  <div className="skeleton h-2 w-20" />
                </div>
              </div>
              <div className="skeleton h-3 w-full" />
              <div className="skeleton h-3 w-3/4" />
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && posts.length === 0 && (
        <div className="text-center py-16">
          <EyeOffIcon />
          <p className="text-[#636e72] mt-4 text-sm">
            {tab === 'feed' ? 'No posts yet. Follow some people to fill your feed.' : 'Nothing to discover right now.'}
          </p>
        </div>
      )}

      {/* Load more */}
      {hasMore && posts.length > 0 && !loading && (
        <div className="text-center mt-6">
          <button onClick={loadMore} className="btn btn-secondary">
            Load more
          </button>
        </div>
      )}
    </div>
  );
}

function EyeOffIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#636e72" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mx-auto">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}
