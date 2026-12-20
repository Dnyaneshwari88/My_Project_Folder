import React, { useEffect } from 'react';
import { X, Heart } from 'lucide-react';
import Avatar from './Avatar';
import { formatRelativeTime, getAvatarColor } from '../utils/format';

/**
 * Displays every username saved in `post.likes` with each member's real avatar color.
 */
export default function LikesModal({ post, onClose, onFilterByUser }) {
  useEffect(() => {
    if (!post) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [post, onClose]);

  if (!post) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="likes-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Heart size={18} color="#F43F5E" fill="#F43F5E" />
            <h2 className="modal-title" id="likes-modal-title">
              Liked by ({post.likesCount})
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          {post.likes.length === 0 ? (
            <p style={{ margin: 0, textAlign: 'center', color: '#64748B' }}>No likes yet.</p>
          ) : (
            <div className="likes-list">
              {post.likes.map((like) => (
                <div key={`${like.userId}-${like.username}`} className="like-row">
                  <div className="like-row-left">
                    <Avatar
                      name={like.username}
                      color={like.avatarColor || getAvatarColor(like.username)}
                      size="sm"
                    />
                    <button
                      type="button"
                      className="like-row-name username-link"
                      onClick={() => {
                        onFilterByUser(like.username);
                        onClose();
                      }}
                    >
                      @{like.username}
                    </button>
                  </div>
                  <span style={{ fontSize: 12, color: '#64748B' }}>
                    {formatRelativeTime(like.likedAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
