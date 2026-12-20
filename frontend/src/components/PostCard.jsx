import React, { useRef, useState } from 'react';
import {
  Heart,
  MessageCircle,
  Share2,
  Trash2,
  BadgeCheck,
  Send,
} from 'lucide-react';
import Avatar from './Avatar';
import { formatLikesSummary, formatRelativeTime } from '../utils/format';

export default function PostCard({
  post,
  currentUser,
  onToggleLike,
  onAddComment,
  onDeleteComment,
  onRequestDeletePost,
  onShowLikes,
  onOpenImage,
  onSharePost,
  onFilterByUser,
  onRequireAuth,
}) {
  const [commentsOpen, setCommentsOpen] = useState(post.commentsCount > 0 && post.commentsCount <= 2);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [showHeartBurst, setShowHeartBurst] = useState(false);

  const commentInputRef = useRef(null);
  const lastTapRef = useRef(0);
  const singleTapTimerRef = useRef(null);

  const isOwner = Boolean(currentUser && String(currentUser.id) === String(post.author.userId));

  function handleOpenComments() {
    setCommentsOpen((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => commentInputRef.current?.focus(), 60);
      }
      return next;
    });
  }

  function triggerHeartBurst() {
    setShowHeartBurst(false);
    window.requestAnimationFrame(() => setShowHeartBurst(true));
    window.setTimeout(() => setShowHeartBurst(false), 720);
  }

  // Single click opens lightbox; double click / double tap likes the post!
  function handleImageClick() {
    const now = Date.now();
    if (now - lastTapRef.current < 270) {
      window.clearTimeout(singleTapTimerRef.current);
      lastTapRef.current = 0;

      if (!currentUser) {
        onRequireAuth('login');
        return;
      }
      triggerHeartBurst();
      if (!post.isLiked) {
        onToggleLike(post.id);
      }
    } else {
      lastTapRef.current = now;
      singleTapTimerRef.current = window.setTimeout(() => {
        onOpenImage(post.imageUrl, post.author.username);
      }, 270);
    }
  }

  async function handleCommentSubmit(event) {
    event.preventDefault();
    if (!currentUser) {
      onRequireAuth('login');
      return;
    }

    const trimmed = commentText.trim();
    if (!trimmed) return;

    setSubmittingComment(true);
    try {
      await onAddComment(post.id, trimmed);
      setCommentText('');
      setCommentsOpen(true);
    } finally {
      setSubmittingComment(false);
    }
  }

  return (
    <article className="card post-card">
      <div className="post-header">
        <div className="post-author">
          <Avatar name={post.author.username} color={post.author.avatarColor} size="md" />
          <div className="post-author-meta">
            <div className="post-author-row">
              <button
                type="button"
                className="post-username username-link"
                onClick={() => onFilterByUser(post.author.username)}
                title={`View posts by @${post.author.username}`}
              >
                {post.author.username}
              </button>
              <span className="verified-badge" title="Member">
                <BadgeCheck size={14} />
              </span>
            </div>
            <div className="post-meta-line">
              <span>@{post.author.username}</span>
              <span>•</span>
              <time dateTime={post.createdAt} title={new Date(post.createdAt).toLocaleString()}>
                {formatRelativeTime(post.createdAt)}
              </time>
            </div>
          </div>
        </div>

        {isOwner && (
          <button
            type="button"
            className="icon-btn danger"
            onClick={() => onRequestDeletePost(post)}
            title="Delete post"
            aria-label="Delete post"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>

      {post.content && <p className="post-content">{post.content}</p>}

      {post.imageUrl && (
        <div
          className="post-image-wrap"
          onClick={handleImageClick}
          role="button"
          tabIndex={0}
          aria-label="Click to zoom or double-click to like"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenImage(post.imageUrl, post.author.username);
            }
          }}
        >
          <img
            src={post.imageUrl}
            alt={post.content ? post.content.slice(0, 80) : `Post by ${post.author.username}`}
            className="post-image"
            loading="lazy"
          />
          {showHeartBurst && (
            <div className="image-heart-burst" aria-hidden="true">
              <Heart size={84} fill="#F43F5E" strokeWidth={0} />
            </div>
          )}
        </div>
      )}

      <div className="post-stats">
        <button
          type="button"
          className="likes-summary-btn"
          disabled={post.likesCount === 0}
          onClick={() => onShowLikes(post)}
          title={post.likesCount > 0 ? 'See everyone who liked this' : undefined}
        >
          {post.likesCount > 0 && (
            <span className="like-dot-badge" aria-hidden="true">
              <Heart size={9} fill="currentColor" strokeWidth={2} />
            </span>
          )}
          <span>{formatLikesSummary(post.likes, currentUser?.id)}</span>
        </button>

        <button
          type="button"
          className="likes-summary-btn"
          onClick={handleOpenComments}
        >
          {post.commentsCount} {post.commentsCount === 1 ? 'comment' : 'comments'}
        </button>
      </div>

      <div className="post-actions">
        <button
          type="button"
          className={`action-btn ${post.isLiked ? 'liked' : ''}`}
          onClick={() => {
            if (!currentUser) {
              onRequireAuth('login');
              return;
            }
            onToggleLike(post.id);
          }}
          aria-pressed={post.isLiked}
        >
          <Heart
            size={17}
            fill={post.isLiked ? 'currentColor' : 'none'}
            strokeWidth={post.isLiked ? 2 : 1.9}
          />
          <span>Like{post.likesCount > 0 ? ` (${post.likesCount})` : ''}</span>
        </button>

        <button
          type="button"
          className={`action-btn ${commentsOpen ? 'active' : ''}`}
          onClick={handleOpenComments}
          aria-expanded={commentsOpen}
        >
          <MessageCircle size={17} />
          <span>Comment</span>
        </button>

        <button
          type="button"
          className="action-btn"
          onClick={() => onSharePost(post)}
        >
          <Share2 size={17} />
          <span>Share</span>
        </button>
      </div>

      {commentsOpen && (
        <div className="comments-section">
          <form className="comment-form" onSubmit={handleCommentSubmit}>
            <Avatar
              name={currentUser ? currentUser.username : 'G'}
              color={currentUser ? currentUser.avatarColor : '#94A3B8'}
              size="sm"
            />
            <input
              ref={commentInputRef}
              type="text"
              className="comment-input"
              placeholder={currentUser ? 'Write a comment...' : 'Log in to comment...'}
              maxLength={500}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onFocus={() => {
                if (!currentUser) {
                  commentInputRef.current?.blur();
                  onRequireAuth('login');
                }
              }}
            />
            <button
              type="submit"
              className="icon-btn"
              disabled={!commentText.trim() || submittingComment}
              aria-label="Send comment"
              style={{
                backgroundColor: commentText.trim() ? '#1A6BFF' : undefined,
                color: commentText.trim() ? '#FFFFFF' : undefined,
              }}
            >
              <Send size={14} />
            </button>
          </form>

          {post.comments.length === 0 ? (
            <div className="comments-empty">No comments yet. Be the first!</div>
          ) : (
            <div className="comments-list">
              {post.comments.map((comment) => {
                const canDelete =
                  currentUser &&
                  (String(currentUser.id) === String(comment.userId) || isOwner);

                return (
                  <div key={comment.id} className="comment-item">
                    <Avatar
                      name={comment.username}
                      color={comment.avatarColor}
                      size="sm"
                    />
                    <div className="comment-bubble">
                      <div className="comment-header">
                        <div>
                          <button
                            type="button"
                            className="comment-author username-link"
                            onClick={() => onFilterByUser(comment.username)}
                          >
                            {comment.username}
                          </button>{' '}
                          <span className="comment-time">
                            • {formatRelativeTime(comment.createdAt)}
                          </span>
                        </div>
                        {canDelete && (
                          <button
                            type="button"
                            className="icon-btn danger"
                            style={{ width: 24, height: 24 }}
                            onClick={() => onDeleteComment(post.id, comment.id)}
                            title="Delete comment"
                            aria-label="Delete comment"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                      <p className="comment-text">{comment.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
