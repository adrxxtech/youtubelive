const paths = {
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  live: 'M4 12a8 8 0 0 1 0-5m16 0a8 8 0 0 1 0 10M7 15a4 4 0 0 1 0-6m10 0a4 4 0 0 1 0 6M12 10v4m0 4h.01',
  plus: 'M12 5v14M5 12h14',
  settings:
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0-5v2m0 14v2m9-9h-2M5 12H3m15.36-6.36-1.42 1.42M6.05 17.95l-1.42 1.42m0-13.72 1.42 1.42m12.31 10.9 1.42 1.42',
  user: 'M20 21a8 8 0 0 0-16 0M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  collapse: 'M15 18l-6-6 6-6',
  expand: 'M9 18l6-6-6-6',
  bell: 'M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 22h4',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  video: 'M15 10l4-2v8l-4-2v3H4V7h11z',
  upload: 'M12 16V4m0 0L8 8m4-4 4 4M5 20h14',
  play: 'M9 6l10 6-10 6z',
  check: 'M5 12l4 4L19 6',
  monitor: 'M3 4h18v12H3zM8 20h8m-4-4v4',
};
export default function Icon({ name, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
