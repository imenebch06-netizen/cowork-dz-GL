/**
 * Motif zellige géométrique très discret, utilisé en fond décoratif.
 * La couleur suit `currentColor` pour s'adapter au contexte.
 */
export default function ZelligePattern({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 192 192"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
    >
      <defs>
        <pattern
          id="dz-zellige"
          width="48"
          height="48"
          patternUnits="userSpaceOnUse"
        >
          <path d="M24 3 29 14 40 8 36 19 45 24 36 29 40 40 29 36 24 45 19 36 8 40 12 29 3 24 12 19 8 8 19 14Z" />
          <path d="M24 14 29 19 34 24 29 29 24 34 19 29 14 24 19 19Z" />
        </pattern>
      </defs>
      <rect width="192" height="192" fill="url(#dz-zellige)" />
    </svg>
  );
}
