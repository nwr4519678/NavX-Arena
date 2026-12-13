import React from 'react';
import { AlgorithmName } from '../../../domain/models/types';

interface Props {
  algo: AlgorithmName;
  color: string;
}

/**
 * Algorithm-specific neon emblem representing how each search algorithm behaves:
 * - BFS: Concentric wavefront rings (level-by-level expansion)
 * - DFS: Deep-dive branching spear (stack probe)
 * - Greedy: Supersonic heuristic dart
 * - A*: 4-point navigation star + compass ring (optimal f = g + h)
 */
export const AlgorithmGlyph: React.FC<Props> = ({ algo, color }) => {
  const glowStyle = { filter: `drop-shadow(0 0 8px ${color}bb)` };

  if (algo === 'BFS') {
    return (
      <svg
        viewBox="0 0 36 28"
        className="w-9 h-7 shrink-0 group-hover:scale-110 transition-transform duration-200"
        style={glowStyle}
        aria-hidden="true"
      >
        <circle cx="18" cy="14" r="11.5" fill="none" stroke={color} strokeWidth="1.3" strokeDasharray="3 2.5" opacity="0.55" />
        <circle cx="18" cy="14" r="7.5" fill={color} fillOpacity="0.14" stroke={color} strokeWidth="1.6" opacity="0.85" />
        <circle cx="18" cy="14" r="3.2" fill={color} />
        <circle cx="29.5" cy="14" r="1.6" fill="#E0F2FE" />
        <circle cx="6.5" cy="14" r="1.6" fill="#E0F2FE" />
      </svg>
    );
  }

  if (algo === 'DFS') {
    return (
      <svg
        viewBox="0 0 36 28"
        className="w-9 h-7 shrink-0 group-hover:scale-110 transition-transform duration-200"
        style={glowStyle}
        aria-hidden="true"
      >
        <path
          d="M8 5 L8 21 M8 11 L18 11 L18 22 M18 16 L28 16"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25 12.5 L30.5 16 L25 19.5"
          fill="none"
          stroke="#F3E8FF"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="8" cy="5" r="2.2" fill={color} />
        <circle cx="18" cy="22" r="1.8" fill={color} opacity="0.6" />
      </svg>
    );
  }

  if (algo === 'Greedy') {
    return (
      <svg
        viewBox="0 0 36 28"
        className="w-9 h-7 shrink-0 group-hover:scale-110 transition-transform duration-200"
        style={glowStyle}
        aria-hidden="true"
      >
        <line x1="4" y1="10" x2="11" y2="10" stroke={color} strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
        <line x1="2" y1="14" x2="9" y2="14" stroke="#FFEDD5" strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
        <line x1="5" y1="18" x2="11" y2="18" stroke={color} strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
        <path
          d="M12 8.5 L31 14 L12 19.5 L16 14 Z"
          fill={color}
          fillOpacity="0.38"
          stroke={color}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="21" cy="14" r="1.7" fill="#FFF7ED" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 36 28"
      className="w-9 h-7 shrink-0 group-hover:scale-110 transition-transform duration-200"
      style={glowStyle}
      aria-hidden="true"
    >
      <circle cx="18" cy="14" r="10.5" fill={color} fillOpacity="0.12" stroke={color} strokeWidth="1.2" opacity="0.65" />
      <path
        d="M18 2.5 L20.8 11.2 L29.5 14 L20.8 16.8 L18 25.5 L15.2 16.8 L6.5 14 L15.2 11.2 Z"
        fill={color}
        fillOpacity="0.45"
        stroke="#A7F3D0"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="14" r="2.2" fill="#ECFDF5" />
    </svg>
  );
};
