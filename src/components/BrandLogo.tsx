export function BrandLogo({
  primaryColor = '#142D4E',
  accentColor = '#D62828',
  goldColor = '#D9A441',
  size = 40,
}: {
  primaryColor?: string;
  accentColor?: string;
  goldColor?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="48" height="48" rx="6" fill={primaryColor} />
      {/* Himalayan double peak silhouette */}
      <path d="M8 33L19 16L27 27L32 20L40 33H8Z" fill="#FFFFFF" fillOpacity="0.95" />
      <path d="M19 16L23 21.5L17 22.5L19 16Z" fill={goldColor} />
      {/* Editorial crimson sun / banner line */}
      <circle cx="34" cy="13" r="4" fill={accentColor} />
      <rect x="8" y="36" width="32" height="2.5" rx="1.25" fill={goldColor} />
    </svg>
  );
}
