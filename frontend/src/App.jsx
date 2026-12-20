import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Search,
  X,
  RefreshCw,
  MessageSquare,
  WifiOff,
  ChevronDown,
} from 'lucide-react';

import { apiRequest } from './api/client';
import { useAuth } from './context/AuthContext';
import { useToast } from './context/ToastContext';

import Navbar from './components/Navbar';
import SidebarRight from './components/SidebarRight';
import BottomNav from './components/BottomNav';
import CreatePostBox from './components/CreatePostBox';
import PostCard from './components/PostCard';
import PostSkeleton from './components/PostSkeleton';
import AuthModal from './components/AuthModal';
import LikesModal from './components/LikesModal';
import ConfirmModal from './components/ConfirmModal';
import ImageLightbox from './components/ImageLightbox';

const PAGE_LIMIT = 8;

const EMPTY_STATS = {
  totalUsers: 0,
  totalPosts: 0,
  totalLikes: 0,
  totalComments: 0,
};

export default function App() {
  const { user, login, signup, logout } = useAuth();
  const { showToast } = useToast();

  // Feed & pagination state
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPosts: 0,
    totalPages: 1,
    hasMore: false,
  });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState('');

  // Filters & search
  const [activeFilter, setActiveFilter] = useState('all'); // all | images | liked | mine
  const [sortBy, setSortBy] = useState('latest'); // latest | popular
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Sidebar community stats
  const [stats, setStats] = useState(EMPTY_STATS);
  const [recentMembers, setRecentMembers] = useState([]);

  // Modals
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login' });
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [likesPost, setLikesPost] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingPost, setDeletingPost] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);

  const requestCounterRef = useRef(0);

  // Debounce search input so typing doesn't spam the API
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 260);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Reset private filters on logout
  useEffect(() => {
    if (!user && (activeFilter === 'mine' || activeFilter === 'liked')) {
      setActiveFilter('all');
    }
  }, [user, activeFilter]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await apiRequest('/api/posts/stats');
      setStats(res.stats || EMPTY_STATS);
      setRecentMembers(res.recentMembers || []);
    } catch {
      // Non-critical sidebar data
    }
  }, []);

  const fetchPosts = useCallback(
    async ({ page = 1, append = false } = {}) => {
      const reqId = ++requestCounterRef.current;

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setFeedError('');
      }

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_LIMIT),
          sort: sortBy,
          filter: activeFilter,
        });
        if (debouncedSearch) {
          params.set('q', debouncedSearch);
        }

        const res = await apiRequest(`/api/posts?${params.toString()}`);
        if (reqId !== requestCounterRef.current) return;

        setPosts((prev) => {
          if (!append) return res.posts;
          const seen = new Set(prev.map((p) => p.id));
          const merged = [...prev];
          for (const item of res.posts) {
            if (!seen.has(item.id)) merged.push(item);
          }
          return merged;
        });
        setPagination(res.pagination);
      } catch (err) {
        if (reqId !== requestCounterRef.current) return;
        const msg = err.message || 'Unable to load posts right now.';
        if (append) {
          showToast(msg, 'error');
        } else {
          setFeedError(msg);
        }
      } finally {
        if (reqId === requestCounterRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [activeFilter, sortBy, debouncedSearch, showToast]
  );

  useEffect(() => {
    fetchPosts({ page: 1, append: false });
  }, [fetchPosts, user?.id]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const replacePostInState = useCallback((updatedPost) => {
    setPosts((prev) => prev.map((p) => (p.id === updatedPost.id ? updatedPost : p)));
    setLikesPost((prev) => (prev && prev.id === updatedPost.id ? updatedPost : prev));
  }, []);

  const openAuthModal = useCallback((mode = 'login') => {
    setAuthModal({ open: true, mode });
  }, []);

  const handleLogin = useCallback(
    async (credentials) => {
      const res = await login(credentials);
      showToast(res.message || 'Welcome back!', 'success');
      fetchStats();
    },
    [login, showToast, fetchStats]
  );

  const handleSignup = useCallback(
    async (details) => {
      const res = await signup(details);
      showToast(res.message || 'Account created!', 'success');
      fetchStats();
    },
    [signup, showToast, fetchStats]
  );

  const handleLogout = useCallback(() => {
    logout();
    showToast('Logged out.', 'info');
  }, [logout, showToast]);

  const handleCreatePost = useCallback(
    async ({ content, imageUrl }) => {
      const res = await apiRequest('/api/posts', {
        method: 'POST',
        body: JSON.stringify({ content, imageUrl }),
      });

      const created = res.post;
      const matchesFilter =
        activeFilter === 'all' ||
        activeFilter === 'mine' ||
        (activeFilter === 'images' && Boolean(created.imageUrl));

      if (matchesFilter && !debouncedSearch) {
        setPosts((prev) => [created, ...prev]);
        setPagination((prev) => ({ ...prev, totalPosts: prev.totalPosts + 1 }));
      } else {
        setActiveFilter('all');
        setSearchInput('');
      }

      fetchStats();
      showToast('Post published!', 'success');
    },
    [activeFilter, debouncedSearch, fetchStats, showToast]
  );

  const handleToggleLike = useCallback(
    async (postId) => {
      if (!user) {
        openAuthModal('login');
        return;
      }

      let previousPost = null;
      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          previousPost = post;

          const alreadyLiked = post.isLiked;
          const nextLikes = alreadyLiked
            ? post.likes.filter((l) => String(l.userId) !== String(user.id))
            : [
                ...post.likes,
                {
                  userId: user.id,
                  username: user.username,
                  avatarColor: user.avatarColor,
                  likedAt: new Date().toISOString(),
                },
              ];

          return {
            ...post,
            isLiked: !alreadyLiked,
            likes: nextLikes,
            likesCount: nextLikes.length,
          };
        })
      );

      try {
        const res = await apiRequest(`/api/posts/${postId}/like`, { method: 'POST' });
        replacePostInState(res.post);

        if (activeFilter === 'liked' && !res.post.isLiked) {
          setPosts((prev) => prev.filter((p) => p.id !== postId));
          setPagination((prev) => ({
            ...prev,
            totalPosts: Math.max(0, prev.totalPosts - 1),
          }));
        }

        fetchStats();
      } catch (err) {
        if (previousPost) replacePostInState(previousPost);
        showToast(err.message || 'Could not update like.', 'error');
      }
    },
    [user, activeFilter, openAuthModal, replacePostInState, fetchStats, showToast]
  );

  const handleAddComment = useCallback(
    async (postId, text) => {
      try {
        const res = await apiRequest(`/api/posts/${postId}/comments`, {
          method: 'POST',
          body: JSON.stringify({ text }),
        });
        replacePostInState(res.post);
        fetchStats();
        showToast('Comment added!', 'success');
      } catch (err) {
        showToast(err.message || 'Could not post comment.', 'error');
        throw err;
      }
    },
    [replacePostInState, fetchStats, showToast]
  );

  const handleDeleteComment = useCallback(
    async (postId, commentId) => {
      try {
        const res = await apiRequest(`/api/posts/${postId}/comments/${commentId}`, {
          method: 'DELETE',
        });
        replacePostInState(res.post);
        fetchStats();
        showToast('Comment removed.', 'info');
      } catch (err) {
        showToast(err.message || 'Could not delete comment.', 'error');
      }
    },
    [replacePostInState, fetchStats, showToast]
  );

  const handleConfirmDeletePost = useCallback(async () => {
    if (!deleteTarget) return;
    setDeletingPost(true);
    try {
      await apiRequest(`/api/posts/${deleteTarget.id}`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setPagination((prev) => ({
        ...prev,
        totalPosts: Math.max(0, prev.totalPosts - 1),
      }));
      setDeleteTarget(null);
      fetchStats();
      showToast('Post deleted.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not delete post.', 'error');
    } finally {
      setDeletingPost(false);
    }
  }, [deleteTarget, fetchStats, showToast]);

  const handleSharePost = useCallback(
    async (post) => {
      const shareText = post.content
        ? `${post.author.username} on SocialPlanet: "${post.content.slice(0, 120)}"`
        : `Check out ${post.author.username}'s post on SocialPlanet!`;

      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(`${shareText} — ${window.location.origin}`);
          showToast('Link copied!', 'success');
        } else {
          showToast('Copy the page URL to share.', 'info');
        }
      } catch {
        showToast('Could not copy link.', 'error');
      }
    },
    [showToast]
  );

  const handleSelectFilter = useCallback(
    (filterKey) => {
      if (!user && (filterKey === 'liked' || filterKey === 'mine')) {
        openAuthModal('login');
        return;
      }
      setActiveFilter(filterKey);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user, openAuthModal]
  );

  const handleFilterByUser = useCallback((username) => {
    setActiveFilter('all');
    setSearchInput(username);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleGoHome = useCallback(() => {
    setActiveFilter('all');
    setSortBy('latest');
    setSearchInput('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <>
      <Navbar
        user={user}
        searchQuery={searchInput}
        onSearchChange={setSearchInput}
        onOpenAuth={openAuthModal}
        onLogout={handleLogout}
        onGoHome={handleGoHome}
        onViewMyPosts={() => handleSelectFilter('mine')}
      />

      <main className="app-shell">
        <section className="feed-column" aria-label="Social feed">
          {/* Mobile Search */}
          <div className="mobile-search">
            <div className="search-wrap" style={{ maxWidth: 'none' }}>
              <span className="search-icon">
                <Search size={17} />
              </span>
              <input
                type="text"
                className="search-input"
                placeholder="Search posts or @usernames..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search posts"
              />
              {searchInput && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Clean Inline Post Composer */}
          <CreatePostBox
            user={user}
            onSubmitPost={handleCreatePost}
            onRequireAuth={openAuthModal}
          />

          {/* Single Clean Filter & Sort Strip */}
          <div className="card feed-tabs-bar">
            <div className="tab-group" role="tablist" aria-label="Filter posts">
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === 'all'}
                className={`tab-pill ${activeFilter === 'all' ? 'active' : ''}`}
                onClick={() => handleSelectFilter('all')}
              >
                All
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === 'images'}
                className={`tab-pill ${activeFilter === 'images' ? 'active' : ''}`}
                onClick={() => handleSelectFilter('images')}
              >
                Photos
              </button>
              {user && (
                <>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeFilter === 'liked'}
                    className={`tab-pill ${activeFilter === 'liked' ? 'active' : ''}`}
                    onClick={() => handleSelectFilter('liked')}
                  >
                    Liked
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeFilter === 'mine'}
                    className={`tab-pill ${activeFilter === 'mine' ? 'active' : ''}`}
                    onClick={() => handleSelectFilter('mine')}
                  >
                    My Posts
                  </button>
                </>
              )}
            </div>

            <select
              className="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort posts"
            >
              <option value="latest">Latest</option>
              <option value="popular">Most Liked</option>
            </select>
          </div>

          {/* Active Search Chip */}
          {debouncedSearch && (
            <div className="active-filter-chip">
              <span>
                Showing results for <strong>“{debouncedSearch}”</strong>
              </span>
              <button
                type="button"
                className="btn btn-sm"
                style={{ padding: '3px 10px', fontSize: 12, color: '#1E40AF', background: '#DBEAFE' }}
                onClick={() => setSearchInput('')}
              >
                <X size={13} />
                Clear
              </button>
            </div>
          )}

          {/* Feed Body */}
          {loading ? (
            <>
              <PostSkeleton />
              <PostSkeleton />
            </>
          ) : feedError ? (
            <div className="card state-card">
              <span className="state-icon" style={{ background: '#FEF2F2', color: '#DC2626' }}>
                <WifiOff size={24} />
              </span>
              <h3>Couldn’t load the feed</h3>
              <p>{feedError}</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => fetchPosts({ page: 1, append: false })}
              >
                <RefreshCw size={15} />
                Try Again
              </button>
            </div>
          ) : posts.length === 0 ? (
            <div className="card state-card">
              <span className="state-icon">
                <MessageSquare size={24} />
              </span>
              <h3>No posts found</h3>
              <p>
                {debouncedSearch
                  ? `No posts matched "${debouncedSearch}".`
                  : activeFilter === 'liked'
                    ? 'Posts you like will show up here.'
                    : activeFilter === 'mine'
                      ? 'You haven’t posted yet. Share something!'
                      : 'Be the first to share a post.'}
              </p>
              {debouncedSearch ? (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setSearchInput('')}
                >
                  Clear Search
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => (user ? setCreateModalOpen(true) : openAuthModal('signup'))}
                >
                  {user ? 'Create Post' : 'Sign Up'}
                </button>
              )}
            </div>
          ) : (
            <>
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUser={user}
                  onToggleLike={handleToggleLike}
                  onAddComment={handleAddComment}
                  onDeleteComment={handleDeleteComment}
                  onRequestDeletePost={setDeleteTarget}
                  onShowLikes={setLikesPost}
                  onOpenImage={(url, author) => setLightboxImage({ url, author })}
                  onSharePost={handleSharePost}
                  onFilterByUser={handleFilterByUser}
                  onRequireAuth={openAuthModal}
                />
              ))}

              <div className="pagination-bar">
                <span className="pagination-meta">
                  Showing {posts.length} of {pagination.totalPosts}{' '}
                  {pagination.totalPosts === 1 ? 'post' : 'posts'}
                </span>
                {pagination.hasMore && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={loadingMore}
                    onClick={() => fetchPosts({ page: pagination.page + 1, append: true })}
                  >
                    <ChevronDown size={16} />
                    {loadingMore ? 'Loading...' : 'Load More'}
                  </button>
                )}
              </div>
            </>
          )}
        </section>

        <SidebarRight
          user={user}
          stats={stats}
          recentMembers={recentMembers}
          onOpenAuth={openAuthModal}
          onViewMyPosts={() => handleSelectFilter('mine')}
          onFilterByUser={handleFilterByUser}
        />
      </main>

      <BottomNav
        activeFilter={activeFilter}
        onSelectFilter={handleSelectFilter}
        onOpenCreate={() => setCreateModalOpen(true)}
        onOpenAuth={openAuthModal}
        user={user}
      />

      <AuthModal
        isOpen={authModal.open}
        initialMode={authModal.mode}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onLogin={handleLogin}
        onSignup={handleSignup}
      />

      {createModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateModalOpen(false);
          }}
        >
          <div className="modal-card wide">
            <div className="modal-header">
              <h2 className="modal-title" id="create-modal-title">
                New Post
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setCreateModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <CreatePostBox
                user={user}
                isModal
                onSubmitPost={handleCreatePost}
                onRequireAuth={openAuthModal}
                onSuccess={() => setCreateModalOpen(false)}
              />
            </div>
          </div>
        </div>
      )}

      <LikesModal
        post={likesPost}
        onClose={() => setLikesPost(null)}
        onFilterByUser={handleFilterByUser}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Post?"
        message="This will permanently remove your post along with its likes and comments."
        confirmLabel="Delete Post"
        busy={deletingPost}
        onConfirm={handleConfirmDeletePost}
        onClose={() => setDeleteTarget(null)}
      />

      <ImageLightbox image={lightboxImage} onClose={() => setLightboxImage(null)} />
    </>
  );
}
