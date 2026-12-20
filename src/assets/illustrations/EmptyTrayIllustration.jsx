/**
 * Minimal monoline empty-state tray + bookmark illustration (v2.0 §4.3).
 */
export function EmptyTrayIllustration({ className = 'h-24 w-24' }) {
  return (
    <svg
      viewBox="0 0 112 96"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M22 46L34 22H78L90 46V70C90 73.3 87.3 76 84 76H28C24.7 76 22 73.3 22 70V46Z"
        fill="#FAF9F6"
        stroke="#1E4D40"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M22 48H42L48 56H64L70 48H90"
        stroke="#1E4D40"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M52 14V40L58 35L64 40V14"
        fill="#EDF4F1"
        stroke="#1E4D40"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M64 20C71 14 77 12 80 14C81 20 75 26 64 25"
        fill="#FBEFE9"
        stroke="#C8643C"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
