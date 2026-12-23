export function PatrifyLogo({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="patrifyBadgeBg" x1="4" y1="3" x2="36" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1b3a29" />
          <stop offset="100%" stopColor="#0a1811" />
        </linearGradient>
        <linearGradient id="patrifyLeafLime" x1="11" y1="9" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d4ff5e" />
          <stop offset="100%" stopColor="#8ce66b" />
        </linearGradient>
        <linearGradient id="patrifyLeafEmerald" x1="9" y1="18" x2="26" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4ade80" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#1f6f4a" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      {/* Rounded squircle emblem ground */}
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="11"
        fill="url(#patrifyBadgeBg)"
        stroke="#d4ff5e"
        strokeOpacity="0.28"
        strokeWidth="1.25"
      />

      {/* Lower folded vault-leaf facet */}
      <path
        d="M11 28.5V19.2C11 16.4 13.2 14.2 16 14.2H22.2C19.2 16.4 17.5 19.3 17.5 23.1V28.5C17.5 29.3 16.8 30 16 30H12.5C11.7 30 11 29.3 11 28.5Z"
        fill="url(#patrifyLeafEmerald)"
      />

      {/* Upper luminous ascending leaf-crest mark */}
      <path
        d="M15.2 10.5H24.6C27.9 10.5 30.2 12.8 30.2 16.1C30.2 21.1 26.2 24.8 20.8 24.8H16.2C18.6 22.9 19.9 20.6 20.4 17.9H23.2C24.5 17.9 25.4 17 25.4 15.8C25.4 14.7 24.5 13.9 23.2 13.9H15.2C13.7 13.9 12.5 12.7 12.5 11.8C12.5 11 13.7 10.5 15.2 10.5Z"
        fill="url(#patrifyLeafLime)"
      />

      {/* Precision growth spark accent */}
      <path
        d="M27.2 24.2L28.1 26.4L30.3 27.3L28.1 28.2L27.2 30.4L26.3 28.2L24.1 27.3L26.3 26.4L27.2 24.2Z"
        fill="#d4ff5e"
      />
    </svg>
  );
}
