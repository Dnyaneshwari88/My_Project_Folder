import React from 'react';
import { getInitials } from '../utils/format';

/**
 * Circular initials avatar with deterministic user accent color.
 */
export default function Avatar({ name, color = '#1A6BFF', size = 'md', className = '' }) {
  return (
    <span
      className={`avatar avatar-${size} ${className}`.trim()}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}
