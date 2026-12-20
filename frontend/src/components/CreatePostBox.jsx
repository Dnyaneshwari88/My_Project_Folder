import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Link2, X, Send, Sparkles } from 'lucide-react';
import Avatar from './Avatar';
import { compressImageToDataUrl } from '../utils/format';

const MAX_POST_LENGTH = 2000;

/**
 * Clean, interactive post composer:
 * - Auto-grows textarea (no clunky resize handle)
 * - Supports drag-and-drop image upload or URL paste
 * - Ctrl+Enter / Cmd+Enter quick submit
 * - Logged-out visitors get a clean single-click prompt instead of a focus trap
 */
export default function CreatePostBox({
  user,
  onSubmitPost,
  onRequireAuth,
  onSuccess,
  isModal = false,
}) {
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto-resize textarea height cleanly to fit content
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [content]);

  // Clean prompt bar when logged out (prevents accidental focus loops on modal close)
  if (!user && !isModal) {
    return (
      <div
        className="card composer-guest"
        role="button"
        tabIndex={0}
        onClick={() => onRequireAuth('login')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onRequireAuth('login');
          }
        }}
      >
        <div className="composer-guest-left">
          <Avatar name="+" color="#94A3B8" size="md" />
          <span>Share a thought or photo with the community...</span>
        </div>
        <span className="btn btn-soft btn-sm">
          <Sparkles size={14} />
          Write Post
        </span>
      </div>
    );
  }

  const canSubmit =
    !submitting &&
    !processingImage &&
    (content.trim().length > 0 || imageUrl.trim().length > 0);

  async function processImageFile(file) {
    if (!file) return;
    setError('');
    setProcessingImage(true);
    try {
      const compressedDataUrl = await compressImageToDataUrl(file, 1200, 0.82);
      setImageUrl(compressedDataUrl);
      setShowUrlInput(false);
      setUrlDraft('');
    } catch (err) {
      setError(err.message || 'Could not process the selected image.');
    } finally {
      setProcessingImage(false);
    }
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    processImageFile(file);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      processImageFile(file);
    }
  }

  function handleApplyUrl() {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      setError('Please enter an image URL.');
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Invalid protocol');
      }
      setError('');
      setImageUrl(trimmed);
      setShowUrlInput(false);
    } catch {
      setError('Please enter a valid http:// or https:// image URL.');
    }
  }

  async function submitCurrentPost() {
    if (!user) {
      onRequireAuth('login');
      return;
    }
    const trimmedContent = content.trim();
    const trimmedImage = imageUrl.trim();
    if (!trimmedContent && !trimmedImage) {
      setError('Write something or attach an image before posting.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onSubmitPost({ content: trimmedContent, imageUrl: trimmedImage });
      setContent('');
      setImageUrl('');
      setUrlDraft('');
      setShowUrlInput(false);
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message || 'Failed to publish post. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    submitCurrentPost();
  }

  return (
    <form
      className={`${isModal ? '' : 'card composer'} ${isDragging ? 'dragging' : ''}`.trim()}
      onSubmit={handleSubmit}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      aria-label="Create a post"
    >
      <div className="composer-top">
        <Avatar
          name={user ? user.username : 'U'}
          color={user ? user.avatarColor : '#94A3B8'}
          size="md"
        />
        <textarea
          ref={textareaRef}
          rows={2}
          className="composer-textarea"
          placeholder={`What's on your mind, ${user?.username || 'friend'}? (Drag & drop an image or type text)`}
          value={content}
          maxLength={MAX_POST_LENGTH}
          onChange={(e) => {
            setContent(e.target.value);
            if (error) setError('');
          }}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && canSubmit) {
              e.preventDefault();
              submitCurrentPost();
            }
          }}
        />
      </div>

      {showUrlInput && (
        <div className="composer-url-row">
          <input
            type="url"
            className="composer-url-input"
            placeholder="Paste image URL (https://...)"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleApplyUrl();
              }
            }}
          />
          <button type="button" className="btn btn-soft btn-sm" onClick={handleApplyUrl}>
            Add
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setShowUrlInput(false)}
            aria-label="Close URL input"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {processingImage && (
        <p style={{ margin: '8px 0 0', fontSize: 12.5, color: '#64748B' }}>
          Optimizing image...
        </p>
      )}

      {imageUrl && (
        <div className="composer-preview">
          <img
            src={imageUrl}
            alt="Post attachment preview"
            onError={() => {
              setError('Unable to load this image URL. Please verify the link.');
              setImageUrl('');
            }}
          />
          <button
            type="button"
            className="preview-remove"
            onClick={() => setImageUrl('')}
            aria-label="Remove image"
            title="Remove image"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {error && (
        <div className="form-error" style={{ marginTop: 10, marginBottom: 0 }}>
          {error}
        </div>
      )}

      <div className="composer-footer">
        <div className="composer-tools">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            hidden
            onChange={handleFileChange}
          />
          <button
            type="button"
            className="tool-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus size={17} color="#10B981" />
            <span>Photo</span>
          </button>

          <button
            type="button"
            className={`tool-btn ${showUrlInput ? 'active' : ''}`}
            onClick={() => setShowUrlInput((prev) => !prev)}
          >
            <Link2 size={17} color="#1A6BFF" />
            <span>URL</span>
          </button>
        </div>

        <div className="composer-right">
          {content.length > 0 && (
            <span className={`char-count ${content.length > MAX_POST_LENGTH - 150 ? 'warn' : ''}`}>
              {content.length}/{MAX_POST_LENGTH}
            </span>
          )}
          <button type="submit" className="btn btn-primary btn-sm" disabled={!canSubmit}>
            <Send size={14} />
            {submitting ? 'Posting...' : 'Post'}
          </button>
        </div>
      </div>
    </form>
  );
}
