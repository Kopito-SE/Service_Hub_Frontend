const paths = {
  salon: (
    <>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M8.6 7.6 20 18M8.6 16.4 20 6" />
    </>
  ),
  garage: (
    <>
      <path d="M3 15l2-6.5A2 2 0 0 1 6.9 7h10.2A2 2 0 0 1 19 8.5L21 15v4h-3v-2H6v2H3z" />
      <circle cx="7.5" cy="13" r="1" />
      <circle cx="16.5" cy="13" r="1" />
    </>
  ),
  cleaning: <path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3" />,
  photography: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <circle cx="12" cy="13.5" r="3.5" />
      <path d="M8 7l1.5-3h5L16 7" />
    </>
  ),
  consulting: <path d="M4 5h16v11H9l-5 4z" />,
  other: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="13" y="4" width="7" height="7" rx="1" />
      <rect x="4" y="13" width="7" height="7" rx="1" />
      <rect x="13" y="13" width="7" height="7" rx="1" />
    </>
  ),
};

export default function Glyph({ category }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {paths[category] || paths.other}
    </svg>
  );
}
