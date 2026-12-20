import React from 'react';
import { Home, Image as ImageIcon, Plus, Heart, User } from 'lucide-react';

/**
 * Sticky bottom navigation bar for mobile viewports — inspired directly by
 * TaskPlanet's bottom navigation Social tab.
 */
export default function BottomNav({
  activeFilter,
  onSelectFilter,
  onOpenCreate,
  onOpenAuth,
  user,
}) {
  return (
    <nav className="bottom-nav" aria-label="Mobile Navigation">
      <button
        type="button"
        className={`bottom-nav-btn ${activeFilter === 'all' ? 'active' : ''}`}
        onClick={() => onSelectFilter('all')}
      >
        <Home size={20} strokeWidth={activeFilter === 'all' ? 2.4 : 1.9} />
        <span>Feed</span>
      </button>

      <button
        type="button"
        className={`bottom-nav-btn ${activeFilter === 'images' ? 'active' : ''}`}
        onClick={() => onSelectFilter('images')}
      >
        <ImageIcon size={20} strokeWidth={activeFilter === 'images' ? 2.4 : 1.9} />
        <span>Photos</span>
      </button>

      <button
        type="button"
        className="bottom-nav-btn"
        onClick={() => (user ? onOpenCreate() : onOpenAuth('signup'))}
        aria-label="Create new post"
      >
        <span className="bottom-nav-create">
          <Plus size={22} strokeWidth={2.5} />
        </span>
      </button>

      <button
        type="button"
        className={`bottom-nav-btn ${activeFilter === 'liked' ? 'active' : ''}`}
        onClick={() => (user ? onSelectFilter('liked') : onOpenAuth('login'))}
      >
        <Heart
          size={20}
          fill={activeFilter === 'liked' ? 'currentColor' : 'none'}
          strokeWidth={activeFilter === 'liked' ? 2.2 : 1.9}
        />
        <span>Liked</span>
      </button>

      <button
        type="button"
        className={`bottom-nav-btn ${activeFilter === 'mine' ? 'active' : ''}`}
        onClick={() => (user ? onSelectFilter('mine') : onOpenAuth('login'))}
      >
        <User size={20} strokeWidth={activeFilter === 'mine' ? 2.4 : 1.9} />
        <span>{user ? 'My Posts' : 'Account'}</span>
      </button>
    </nav>
  );
}
