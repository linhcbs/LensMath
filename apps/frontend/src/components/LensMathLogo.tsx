import React from 'react';

interface LensMathLogoProps {
  /** Size in pixels (width & height), defaults to 32 */
  size?: number;
  /** Additional CSS class names */
  className?: string;
}

export function LensMathLogo({ size = 32, className = '' }: LensMathLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="logoBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#283A60" />
          <stop offset="50%" stopColor="#1E2A45" />
          <stop offset="100%" stopColor="#111A2C" />
        </linearGradient>

        <linearGradient id="logoGoldVibrant" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF5B8" />
          <stop offset="25%" stopColor="#FCD34D" />
          <stop offset="65%" stopColor="#E8B84B" />
          <stop offset="100%" stopColor="#C28A1E" />
        </linearGradient>

        <linearGradient id="logoGlint" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      {/* Squircle base with golden rim */}
      <rect
        x="18"
        y="18"
        width="476"
        height="476"
        rx="120"
        fill="url(#logoBgGrad)"
        stroke="url(#logoGoldVibrant)"
        strokeWidth="18"
      />

      {/* Optical Lens Ring (Bezel) */}
      <circle
        cx="256"
        cy="256"
        r="192"
        fill="#141D30"
        stroke="url(#logoGoldVibrant)"
        strokeWidth="16"
      />

      {/* Subtle reticle scale ring */}
      <circle
        cx="256"
        cy="256"
        r="166"
        fill="none"
        stroke="#FDE68A"
        strokeWidth="2.5"
        strokeOpacity="0.4"
        strokeDasharray="10 8"
      />

      {/* Specular glass reflection arc */}
      <path
        d="M 134 186 A 166 166 0 0 1 276 94"
        fill="none"
        stroke="url(#logoGlint)"
        strokeWidth="15"
        strokeLinecap="round"
      />

      {/* Bold Mathematical Sigma (Σ) */}
      <polygon
        points="
          160,136 
          342,136 
          342,188 
          308,188 
          308,182 
          216,182 
          278,256 
          216,330 
          308,330 
          308,324 
          342,324 
          342,376 
          160,376 
          160,336 
          212,256 
          160,176"
        fill="url(#logoGoldVibrant)"
        stroke="#FFFDF0"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Optical Focal Spark */}
      <g transform="translate(376, 256)">
        <path
          d="M 0 -34 Q 0 0 34 0 Q 0 0 0 34 Q 0 0 -34 0 Q 0 0 0 -34 Z"
          fill="#FFFFFF"
        />
        <circle cx="0" cy="0" r="9" fill="#38BDF8" />
        <circle cx="0" cy="0" r="4.5" fill="#FFFFFF" />
      </g>

      {/* Left reference anchor node */}
      <circle cx="132" cy="256" r="6" fill="#FCD34D" />
    </svg>
  );
}
