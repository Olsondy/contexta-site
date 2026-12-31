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

/** Edition Loom mark, same drawing as contexta-server `public/brand/`; colours follow the page theme. */
export function LoomMark({ size }: { size: number }) {
  return (
    <svg
      className="loom-mark"
      viewBox="0 0 128 128"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M40 8H106A10 10 0 0 1 116 18V26A10 10 0 0 1 106 36H46A6 6 0 0 0 40 42V82A6 6 0 0 0 46 88H106A10 10 0 0 1 116 98V106A10 10 0 0 1 106 116H40A28 28 0 0 1 12 88V36A28 28 0 0 1 40 8Z"
        fill="var(--loom-spine)"
      />
      <rect x="52" y="48" width="64" height="28" rx="10" fill="var(--loom-thread)" />
    </svg>
  )
}
