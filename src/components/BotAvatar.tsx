import React from 'react';
import { RunMode } from '../types/bot';

interface BotAvatarProps {
  color: string;
  runMode: RunMode;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  hasCrown?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 22,
  sm: 32,
  md: 42,
  lg: 54,
};

export const BotAvatar: React.FC<BotAvatarProps> = ({
  color,
  runMode,
  size = 'md',
  hasCrown = false,
  className = '',
}) => {
  const px = SIZE_MAP[size];

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${className}`}
      style={{ width: px, height: px }}
      aria-hidden="true"
    >
      {hasCrown && (
        <span
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[11px] leading-none drop-shadow-xs"
          title="热门人气 Bot"
        >
          👑
        </span>
      )}

      <svg
        width={px}
        height={px}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-xs"
      >
        <defs>
          <radialGradient id={`gloss-${color.replace('#', '')}-${runMode}`} cx="32%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
            <stop offset="45%" stopColor={color} stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.24" />
          </radialGradient>
        </defs>

        {runMode === 'schedule' && (
          <>
            <circle cx="24" cy="24" r="20" fill={color} />
            <circle cx="24" cy="24" r="20" fill={`url(#gloss-${color.replace('#', '')}-${runMode})`} />
          </>
        )}

        {runMode === 'skill' && (
          <>
            <rect x="5" y="5" width="38" height="38" rx="12" fill={color} />
            <rect x="5" y="5" width="38" height="38" rx="12" fill={`url(#gloss-${color.replace('#', '')}-${runMode})`} />
          </>
        )}

        {runMode === 'integration' && (
          <>
            <path
              d="M24 3.5L41.5 13.6C42.7 14.3 43.5 15.6 43.5 17V31C43.5 32.4 42.7 33.7 41.5 34.4L24 44.5L6.5 34.4C5.3 33.7 4.5 32.4 4.5 31V17C4.5 15.6 5.3 14.3 6.5 13.6L24 3.5Z"
              fill={color}
            />
            <path
              d="M24 3.5L41.5 13.6C42.7 14.3 43.5 15.6 43.5 17V31C43.5 32.4 42.7 33.7 41.5 34.4L24 44.5L6.5 34.4C5.3 33.7 4.5 32.4 4.5 31V17C4.5 15.6 5.3 14.3 6.5 13.6L24 3.5Z"
              fill={`url(#gloss-${color.replace('#', '')}-${runMode})`}
            />
          </>
        )}

        {runMode === 'group' && (
          <>
            <circle cx="22" cy="26" r="17.5" fill={color} />
            <circle cx="22" cy="26" r="17.5" fill={`url(#gloss-${color.replace('#', '')}-${runMode})`} />
            {/* Orbiting satellite bot */}
            <circle cx="38.5" cy="11.5" r="6.8" fill="#2563eb" stroke="#ffffff" strokeWidth="1.8" />
            <circle cx="36.8" cy="10.2" r="1.1" fill="#ffffff" />
            <circle cx="40.2" cy="10.2" r="1.1" fill="#ffffff" />
          </>
        )}

        {/* Signature glossy highlight dot */}
        <ellipse
          cx={runMode === 'group' ? 15 : 17}
          cy={runMode === 'group' ? 16 : 14}
          rx="4.2"
          ry="2.2"
          transform={`rotate(-28 ${runMode === 'group' ? 15 : 17} ${runMode === 'group' ? 16 : 14})`}
          fill="#ffffff"
          fillOpacity="0.26"
        />

        {/* Cute tilted eyes */}
        <rect
          x={runMode === 'group' ? 19 : 21.5}
          y={runMode === 'group' ? 18 : 16.5}
          width="3.2"
          height="7.5"
          rx="1.6"
          transform={`rotate(12 ${runMode === 'group' ? 19 : 21.5} ${runMode === 'group' ? 18 : 16.5})`}
          fill="#ffffff"
        />
        <rect
          x={runMode === 'group' ? 25.5 : 28.2}
          y={runMode === 'group' ? 17.5 : 16}
          width="3.2"
          height="7.5"
          rx="1.6"
          transform={`rotate(12 ${runMode === 'group' ? 25.5 : 28.2} ${runMode === 'group' ? 17.5 : 16})`}
          fill="#ffffff"
        />
      </svg>
    </div>
  );
};
