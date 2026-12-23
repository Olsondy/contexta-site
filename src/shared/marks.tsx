export function ContextaMark() {
  return (
    <svg className="mark" viewBox="0 0 100 100" aria-hidden="true">
      <g transform="matrix(1.2 0 0 1.2 -17.8 -16.4)">
        <path
          d="M69 26 A31 31 0 1 1 27 67"
          fill="none"
          stroke="currentColor"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <g fill="currentColor">
          <circle cx="67" cy="34" r="3.4" opacity=".42" />
          <circle cx="58" cy="43" r="4.5" opacity=".62" />
          <circle cx="48" cy="53" r="5.6" opacity=".82" />
          <circle cx="36" cy="65" r="7.2" />
        </g>
      </g>
    </svg>
  )
}

const LOOM_NIB =
  'M0 45C-7 30-21 15-22-3C-22-13-18-21-13-27C-5-29 5-29 13-27C18-21 22-13 22-3C21 15 7 30 0 45Z'
const LOOM_SHAFT = 'M-13-27C-14-37-14-46-13-56C-5-59 5-59 13-56C14-46 14-37 13-27C5-29-5-29-13-27Z'

/** Edition Loom quill mark, same drawing as contexta-server `public/brand/`; colours follow the page theme. */
export function LoomMark({ size }: { size: number }) {
  return (
    <svg
      className="loom-mark"
      viewBox="17 -1 115 115"
      width={size}
      height={size}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M37 93C35 106 50 110 65 106C82 101 95 91 91 82C87 74 76 80 79 91C82 102 98 107 112 99"
        stroke="var(--loom-thread)"
        strokeWidth="5.4"
      />
      <g transform="translate(63 56) rotate(35)">
        <path d={LOOM_SHAFT} fill="var(--loom-shaft)" />
        <path
          d="M-13-48C-5-51 5-51 13-48M-13-40C-5-43 5-43 13-40M-13-32C-5-35 5-35 13-32"
          stroke="var(--loom-thread)"
          strokeWidth="4.2"
          strokeLinecap="butt"
        />
        <g stroke="var(--loom-outline)" strokeWidth="4.8">
          <path d={LOOM_SHAFT} />
          <path d={LOOM_NIB} fill="var(--loom-nib)" />
          <path d="M0 42V4" strokeWidth="3.8" />
          <circle cy="-3" r="5" fill="var(--loom-thread)" strokeWidth="3" />
        </g>
      </g>
    </svg>
  )
}

/** Simplified drawing for sizes below 20px, same as the /studio/ tab icon. */
export function LoomMarkSmall({ size }: { size: number }) {
  return (
    <svg
      className="loom-mark"
      viewBox="6 -1 96 96"
      width={size}
      height={size}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 80C30 93 56 93 88 84" stroke="#ea832a" strokeWidth="10" />
      <g transform="translate(47 41) rotate(38)">
        <path d="M-13-24V-36H13V-24Z" fill="#ea832a" stroke="#ea832a" strokeWidth="4" />
        <path
          d="M0 45C-9 30-27 14-27-4C-27-12-23-18-18-22H18C23-18 27-12 27-4C27 14 9 30 0 45Z"
          fill="#8573b5"
          stroke="#8573b5"
          strokeWidth="3"
        />
        <path d="M0 32V2" stroke="#fff" strokeWidth="7" />
      </g>
    </svg>
  )
}
