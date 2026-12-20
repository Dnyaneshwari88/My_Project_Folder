import React from 'react';
import { Globe, Search, X, LogOut } from 'lucide-react';
import Avatar from './Avatar';

export default function Navbar({
  user,
  searchQuery,
  onSearchChange,
  onOpenAuth,
  onLogout,
  onGoHome,
  onViewMyPosts,
}) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button
          type="button"
          className="brand"
          onClick={onGoHome}
          aria-label="Go to SocialPlanet Home"
        >
          <span className="brand-mark">
            <Globe size={19} />
          </span>
          <span className="brand-name">SocialPlanet</span>
        </button>

        <div className="search-wrap" role="search">
          <span className="search-icon">
            <Search size={17} />
          </span>
          <input
            type="text"
            className="search-input"
            placeholder="Search posts or @usernames..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search posts"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="navbar-actions">
          {user ? (
            <>
              <button
                type="button"
                className="user-pill"
                onClick={onViewMyPosts}
                title="View my posts"
              >
                <Avatar name={user.username} color={user.avatarColor} size="sm" />
                <span className="user-pill-name">@{user.username}</span>
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={onLogout}
                title="Log out"
                aria-label="Log out"
              >
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onOpenAuth('login')}
              >
                Log in
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenAuth('signup')}
              >
                Sign up
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
