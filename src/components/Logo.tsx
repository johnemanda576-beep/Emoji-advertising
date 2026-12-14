import React from 'react';

interface LogoProps {
  compact?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ compact = false }) => {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width="34"
        height="34"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="10" className="fill-slate-900 dark:fill-white" />
        {/* Expressive E-A-O geometric monogram + subtle smile arc */}
        <path
          d="M9 13H16M9 19H14.5M9 25H16M9 13V25"
          stroke="#F59E0B"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M18.5 25L22 13L25.5 25M19.6 21.5H24.4"
          stroke="#38BDF8"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="30.5"
          cy="19"
          r="4.2"
          stroke="#FB7185"
          strokeWidth="2.4"
        />
        <path
          d="M12 30.5C15.8 33.2 24.2 33.2 28 30.5"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <span className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
          EMOJI ADVERTISING
        </span>
      )}
    </span>
  );
};
