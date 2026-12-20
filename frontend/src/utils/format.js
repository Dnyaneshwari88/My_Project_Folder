const AVATAR_COLORS = [
  '#1A6BFF',
  '#0EA5E9',
  '#10B981',
  '#8B5CF6',
  '#F59E0B',
  '#EC4899',
  '#EF4444',
  '#14B8A6',
];

/**
 * Deterministic fallback avatar color matching the backend palette.
 */
export function getAvatarColor(seed = 'user') {
  let hash = 0;
  const text = String(seed);
  for (let i = 0; i < text.length; i += 1) {
    hash = text.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

/**
 * Formats an ISO date string into a concise relative timestamp (e.g., "Just now", "5m ago", "2d ago").
 */
export function formatRelativeTime(dateInput) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);

  if (Number.isNaN(diffSec) || diffSec < 0) return 'Just now';
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

/**
 * Extracts 1-2 uppercase initials from a username for avatar circles.
 */
export function getInitials(name = 'U') {
  const cleaned = String(name).trim().replace(/[_.-]+/g, ' ');
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/**
 * Formats a concise "Liked by..." label highlighting real usernames.
 */
export function formatLikesSummary(likes = [], currentUserId = null) {
  if (!Array.isArray(likes) || likes.length === 0) {
    return 'Be the first to like';
  }

  const viewerLike = currentUserId
    ? likes.find((l) => String(l.userId) === String(currentUserId))
    : null;
  const others = viewerLike
    ? likes.filter((l) => String(l.userId) !== String(currentUserId))
    : likes;

  if (viewerLike) {
    if (others.length === 0) return 'Liked by you';
    if (others.length === 1) return `You and ${others[0].username}`;
    return `You, ${others[0].username} and ${others.length - 1} other${others.length - 1 > 1 ? 's' : ''}`;
  }

  if (likes.length === 1) return `Liked by ${likes[0].username}`;
  if (likes.length === 2) return `Liked by ${likes[0].username} and ${likes[1].username}`;
  return `Liked by ${likes[0].username} and ${likes.length - 1} others`;
}

/**
 * Compresses an uploaded image file client-side via <canvas> so uploads are snappy
 * and stay well within MongoDB/API payload limits even without external storage.
 */
export function compressImageToDataUrl(file, maxWidth = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }

    // Keep animated GIFs intact as-is
    if (file.type === 'image/gif') {
      if (file.size > 2.5 * 1024 * 1024) {
        reject(new Error('GIF must be under 2.5 MB.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read GIF file.'));
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not load the selected image.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
