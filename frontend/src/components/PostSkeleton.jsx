import React from 'react';

export default function PostSkeleton() {
  return (
    <div className="card skeleton-card" aria-hidden="true">
      <div className="skeleton-row">
        <div className="skeleton" style={{ width: 42, height: 42, borderRadius: '50%' }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="skeleton" style={{ width: '38%', height: 14 }} />
          <div className="skeleton" style={{ width: '24%', height: 11 }} />
        </div>
      </div>
      <div className="skeleton" style={{ width: '94%', height: 14 }} />
      <div className="skeleton" style={{ width: '76%', height: 14 }} />
      <div className="skeleton" style={{ width: '100%', height: 190, borderRadius: 14 }} />
    </div>
  );
}
