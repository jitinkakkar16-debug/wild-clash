import React, { useState } from 'react';
import type { LocationId } from '../data/locations';
import { getPortraitUrl } from '../data/animals';

interface AnimalEmblemProps {
  id: string;
  color: string;
  className?: string;
}

/**
 * Renders src/assets/animals/<id>.png if present, falling back gracefully
 * to a bespoke crisp heraldic SVG emblem for each of the 20 Wild Clash animals.
 */
export const AnimalEmblem: React.FC<AnimalEmblemProps> = ({
  id,
  color,
  className = 'w-full h-full',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const portraitUrl = getPortraitUrl(id);

  if (portraitUrl && !imgFailed) {
    return (
      <img
        src={portraitUrl}
        alt=""
        onError={() => setImgFailed(true)}
        draggable={false}
        className={`${className} object-cover select-none`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle radiant medallion backdrop */}
      <circle cx="32" cy="32" r="28" fill={color} fillOpacity="0.16" />
      <circle cx="32" cy="32" r="24" stroke={color} strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="3 2" />
      {renderAnimalGlyph(id)}
    </svg>
  );
};

function renderAnimalGlyph(id: string): React.ReactNode {
  const stroke = '#fff7e6';
  const fill = 'rgba(255, 248, 232, 0.92)';
  const shade = 'rgba(20, 20, 24, 0.35)';

  switch (id) {
    case 'snake':
      return (
        <g>
          <path
            d="M17 48c0-6 10-7 16-9s13-6 13-13c0-6-5-11-12-11-5 0-9 3-9 7 0 3 2 5 5 5"
            stroke={fill}
            strokeWidth="5.2"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="29" cy="19" r="5" fill={fill} />
          <circle cx="27.5" cy="18" r="1.2" fill="#0d1917" />
          <path d="M24 20l-5 1.5m2.5-.7l-2.5 2.5" stroke="#ff6b6b" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'fox':
      return (
        <g>
          <path d="M16 14l10 14-12 6 2-20zM48 14L38 28l12 6-2-20z" fill={fill} />
          <path d="M14 34c4-8 10-12 18-12s14 4 18 12l-18 18-18-18z" fill={fill} />
          <path d="M22 36l10 14 10-14-10 4-10-4z" fill={shade} />
          <circle cx="25" cy="31" r="2.2" fill="#0d1917" />
          <circle cx="39" cy="31" r="2.2" fill="#0d1917" />
          <path d="M29 44h6l-3 4z" fill="#0d1917" />
        </g>
      );
    case 'leopard':
      return (
        <g>
          <circle cx="20" cy="20" r="6" fill={fill} />
          <circle cx="44" cy="20" r="6" fill={fill} />
          <path d="M16 32c0-10 7-16 16-16s16 6 16 16c0 10-7 18-16 18s-16-8-16-18z" fill={fill} />
          <circle cx="26" cy="22" r="1.8" fill={shade} />
          <circle cx="38" cy="22" r="1.8" fill={shade} />
          <circle cx="32" cy="19" r="1.6" fill={shade} />
          <ellipse cx="25" cy="31" rx="2.6" ry="2" fill="#0d1917" />
          <ellipse cx="39" cy="31" rx="2.6" ry="2" fill="#0d1917" />
          <path d="M28 39h8l-4 4z" fill="#0d1917" />
          <path d="M20 40h7M37 40h7M21 44l6-1M43 44l-6-1" stroke="#0d1917" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      );
    case 'crocodile':
      return (
        <g>
          <path d="M10 34l12-8h14l18 4-6 10-16 2-18-2-4-6z" fill={fill} />
          <path d="M14 35l4 3 4-3 4 3 4-3 4 3 4-3" stroke="#0d1917" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="38" cy="24" r="4" fill={fill} />
          <circle cx="38" cy="24" r="1.7" fill="#0d1917" />
          <path d="M46 28l4-3M20 26l-3-3M26 26l-2-3" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case 'octopus':
      return (
        <g>
          <path d="M20 28c0-9 5.5-15 12-15s12 6 12 15c0 6-3 10-12 10s-12-4-12-10z" fill={fill} />
          <circle cx="27" cy="27" r="2.5" fill="#0d1917" />
          <circle cx="37" cy="27" r="2.5" fill="#0d1917" />
          <path
            d="M22 36c-3 5-9 6-9 12M27 37c-1 7-6 11-4 14M37 37c1 7 6 11 4 14M42 36c3 5 9 6 9 12"
            stroke={fill}
            strokeWidth="3.8"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    case 'wolves':
      return (
        <g>
          <path d="M16 14l9 13-11 7 2-20zM48 14l-9 13 11 7-2-20z" fill={fill} />
          <path d="M16 32c3-8 9-12 16-12s13 4 16 12l-6 12-10 8-10-8-6-12z" fill={fill} />
          <path d="M23 32l4 2-4 2M41 32l-4 2 4 2" fill="#211408" />
          <path d="M27 42h10l-5 6z" fill="#211408" />
          <path d="M25 26l7 4 7-4" stroke={shade} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'hyenas':
      return (
        <g>
          <circle cx="20" cy="18" r="7" fill={fill} />
          <circle cx="44" cy="18" r="7" fill={fill} />
          <path d="M17 33c0-10 7-15 15-15s15 5 15 15c0 9-6 16-15 16s-15-7-15-16z" fill={fill} />
          <path d="M22 40c3 5 17 5 20 0-3-3-17-3-20 0z" fill="#211408" />
          <path d="M26 40l2 3 2-3 2 3 2-3 2 3 2-3" fill={fill} />
          <circle cx="25" cy="30" r="2.3" fill="#211408" />
          <circle cx="39" cy="30" r="2.3" fill="#211408" />
        </g>
      );
    case 'elephants':
      return (
        <g>
          <path d="M8 22c0-7 8-11 14-6v22c-6 4-14 0-14-16zM56 22c0-7-8-11-14-6v22c6 4 14 0 14-16z" fill={fill} opacity="0.88" />
          <path d="M20 22c0-8 5-12 12-12s12 4 12 12v14c0 6-3 10-7 11v5h-10v-5c-4-1-7-5-7-11V22z" fill={fill} />
          <path d="M22 39c-5 2-7 8-5 12M42 39c5 2 7 8 5 12" stroke="#f5deb3" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <circle cx="26.5" cy="27" r="2" fill="#211408" />
          <circle cx="37.5" cy="27" r="2" fill="#211408" />
        </g>
      );
    case 'wild_boars':
      return (
        <g>
          <path d="M14 26c0-9 8-14 18-14s18 5 18 14c0 12-8 20-18 20s-18-8-18-20z" fill={fill} />
          <ellipse cx="32" cy="38" rx="9" ry="6.5" fill={shade} />
          <circle cx="28.5" cy="38" r="1.8" fill="#1a120a" />
          <circle cx="35.5" cy="38" r="1.8" fill="#1a120a" />
          <path d="M21 37c-6-1-9-7-7-13M43 37c6-1 9-7 7-13" stroke={fill} strokeWidth="3.6" strokeLinecap="round" fill="none" />
          <circle cx="24" cy="25" r="2.2" fill="#1a120a" />
          <circle cx="40" cy="25" r="2.2" fill="#1a120a" />
        </g>
      );
    case 'buffaloes':
      return (
        <g>
          <path d="M11 22c-3-8 6-14 12-9M53 22c3-8-6-14-12-9" stroke={fill} strokeWidth="4.6" strokeLinecap="round" fill="none" />
          <path d="M18 22h28l4 14-8 14H22l-8-14 4-14z" fill={fill} />
          <circle cx="25" cy="31" r="2.2" fill="#211408" />
          <circle cx="39" cy="31" r="2.2" fill="#211408" />
          <ellipse cx="32" cy="43" rx="6" ry="3.5" fill="#211408" />
          <circle cx="32" cy="46" r="3" stroke="#f5c54f" strokeWidth="2" fill="none" />
        </g>
      );
    case 'monkeys':
      return (
        <g>
          <circle cx="13" cy="32" r="7" fill={fill} />
          <circle cx="51" cy="32" r="7" fill={fill} />
          <circle cx="32" cy="30" r="16" fill={fill} />
          <path d="M21 33c0-5 5-8 11-8s11 3 11 8-4 13-11 13-11-8-11-13z" fill="#1b1c36" opacity="0.3" />
          <circle cx="26" cy="29" r="2.4" fill="#14142b" />
          <circle cx="38" cy="29" r="2.4" fill="#14142b" />
          <path d="M26 39c3 3.5 9 3.5 12 0" stroke="#14142b" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'squirrels':
      return (
        <g>
          <path d="M36 46c12-2 18-16 12-26-4-7-14-4-12 6 1 5-4 8-8 10" stroke={fill} strokeWidth="6" strokeLinecap="round" fill="none" />
          <circle cx="25" cy="24" r="9" fill={fill} />
          <path d="M19 16l3-6 4 6" fill={fill} />
          <path d="M20 33c-3 8-2 15 4 17h12c1-7-2-14-8-17h-8z" fill={fill} />
          <circle cx="22.5" cy="23" r="1.8" fill="#14142b" />
        </g>
      );
    case 'mountain_goats':
      return (
        <g>
          <path d="M26 20c-4-9-11-10-14-5M38 20c4-9 11-10 14-5" stroke={fill} strokeWidth="3.8" strokeLinecap="round" fill="none" />
          <path d="M20 22h24l-5 24-7 6-7-6-5-24z" fill={fill} />
          <path d="M28 50l4 7 4-7" fill={fill} />
          <circle cx="26" cy="30" r="2" fill="#14142b" />
          <circle cx="38" cy="30" r="2" fill="#14142b" />
          <path d="M29 41h6" stroke="#14142b" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'lynxes':
      return (
        <g>
          <path d="M17 16l6 12-10 4 4-16zM47 16l-6 12 10 4-4-16z" fill={fill} />
          <path d="M17 16l-3-7M47 16l3-7" stroke={fill} strokeWidth="3" strokeLinecap="round" />
          <path d="M13 33c4-9 11-13 19-13s15 4 19 13l-8 14-11 4-11-4-8-14z" fill={fill} />
          <path d="M22 31h6l-3 3zM36 31h6l-3 3z" fill="#14142b" />
          <path d="M28 40h8l-4 4z" fill="#14142b" />
        </g>
      );
    case 'raccoons':
      return (
        <g>
          <path d="M17 18l8 6-10 6 2-12zM47 18l-8 6 10 6-2-12z" fill={fill} />
          <ellipse cx="32" cy="34" rx="18" ry="14" fill={fill} />
          <path d="M16 32c3-5 12-5 16 1 4-6 13-6 16-1-3 6-12 6-16 2-4 4-13 4-16-2z" fill="#181933" />
          <circle cx="24" cy="33" r="2.2" fill="#ffffff" />
          <circle cx="40" cy="33" r="2.2" fill="#ffffff" />
          <circle cx="32" cy="41" r="2.5" fill="#181933" />
        </g>
      );
    case 'lions':
      return (
        <g>
          <path d="M32 8l6 6 8-2 2 8 7 5-3 8 3 8-7 5-2 8-8-2-6 6-6-6-8 2-2-8-7-5 3-8-3-8 7-5 2-8 8 2z" fill={fill} opacity="0.88" />
          <circle cx="32" cy="32" r="13" fill="#2e110e" opacity="0.22" />
          <circle cx="32" cy="31" r="11.5" fill={fill} />
          <circle cx="27" cy="29" r="2" fill="#2e110e" />
          <circle cx="37" cy="29" r="2" fill="#2e110e" />
          <path d="M29 35h6l-3 3.5z" fill="#2e110e" />
        </g>
      );
    case 'tigers':
      return (
        <g>
          <circle cx="18" cy="18" r="5.5" fill={fill} />
          <circle cx="46" cy="18" r="5.5" fill={fill} />
          <path d="M15 32c0-10 7-15 17-15s17 5 17 15-7 17-17 17-17-7-17-17z" fill={fill} />
          <path d="M26 17l2 6M32 16v7M38 17l-2 6M16 32h7M41 32h7M18 37h6M40 37h6" stroke="#2e110e" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="26" cy="30" r="2" fill="#2e110e" />
          <circle cx="38" cy="30" r="2" fill="#2e110e" />
          <path d="M29 38h6l-3 3z" fill="#2e110e" />
        </g>
      );
    case 'gorillas':
      return (
        <g>
          <path d="M17 26c0-10 6-15 15-15s15 5 15 15v14c0 8-6 13-15 13s-15-5-15-13V26z" fill={fill} />
          <rect x="21" y="25" width="22" height="6" rx="3" fill="#2e110e" />
          <circle cx="26.5" cy="28" r="1.8" fill={fill} />
          <circle cx="37.5" cy="28" r="1.8" fill={fill} />
          <ellipse cx="32" cy="40" rx="8.5" ry="6" fill={shade} />
          <circle cx="29" cy="38" r="1.6" fill="#2e110e" />
          <circle cx="35" cy="38" r="1.6" fill="#2e110e" />
          <path d="M27 43h10" stroke="#2e110e" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case 'rhinoceroses':
      return (
        <g>
          <path d="M12 42V28c0-6 6-10 14-10h12l8-11 2 13 6 4-4 14-10 4H12z" fill={fill} />
          <path d="M40 20l4-6 1 7" fill="#fff7e6" />
          <circle cx="34" cy="27" r="2" fill="#2e110e" />
          <path d="M22 18v24" stroke="#2e110e" strokeWidth="1.8" opacity="0.4" />
        </g>
      );
    case 'hippopotamuses':
      return (
        <g>
          <circle cx="20" cy="18" r="4.5" fill={fill} />
          <circle cx="44" cy="18" r="4.5" fill={fill} />
          <path d="M15 28c0-7 7-11 17-11s17 4 17 11l3 11c0 7-8 12-20 12s-20-5-20-12l3-11z" fill={fill} />
          <circle cx="25" cy="27" r="2" fill="#2e110e" />
          <circle cx="39" cy="27" r="2" fill="#2e110e" />
          <ellipse cx="32" cy="40" rx="13" ry="7.5" fill={shade} />
          <circle cx="26" cy="39" r="2.2" fill="#2e110e" />
          <circle cx="38" cy="39" r="2.2" fill="#2e110e" />
          <rect x="24" y="45" width="3.5" height="4" rx="1" fill="#fff" />
          <rect x="36.5" y="45" width="3.5" height="4" rx="1" fill="#fff" />
        </g>
      );
    default:
      return <circle cx="32" cy="32" r="14" fill={fill} />;
  }
}

export const LocationIcon: React.FC<{ id: LocationId; className?: string }> = ({
  id,
  className = 'w-4 h-4',
}) => {
  switch (id) {
    case 'tar_pit':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <ellipse cx="12" cy="16" rx="8" ry="4" fill="currentColor" fillOpacity="0.3" />
          <circle cx="9" cy="11" r="2" />
          <circle cx="15" cy="9" r="1.5" />
          <circle cx="13" cy="14" r="1" fill="currentColor" />
        </svg>
      );
    case 'echo_canyon':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 20L8 6l4 9 4-11 5 16" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'canopy_ridge':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3l6 7h-3l4 6H5l4-6H6l6-7z" fill="currentColor" fillOpacity="0.25" strokeLinejoin="round" />
          <path d="M12 16v5" strokeLinecap="round" />
        </svg>
      );
    case 'silent_gorge':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 4l16 16" strokeLinecap="round" />
          <path d="M9 9a4 4 0 006 6M12 4v3m0 10v3" strokeLinecap="round" />
        </svg>
      );
    case 'highland_ledge':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 17h8l4-6h4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14 7l3-3 3 3M17 4v6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'scavenger_pit':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M5 10l2 9h10l2-9" strokeLinejoin="round" />
          <path d="M8 10V7a4 4 0 018 0v3" strokeLinecap="round" />
          <path d="M12 13v4M10 15h4" strokeLinecap="round" />
        </svg>
      );
  }
};
