import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function ImageLightbox({ image, onClose }) {
  useEffect(() => {
    if (!image) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [image, onClose]);

  if (!image) return null;

  return (
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Full image preview"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button type="button" className="lightbox-close" onClick={onClose} aria-label="Close preview">
        <X size={20} />
      </button>
      <img src={image.url} alt={`Shared by ${image.author}`} className="lightbox-img" />
    </div>
  );
}
