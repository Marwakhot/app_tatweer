import { forwardRef } from "react";

// The LIWA 2026 · Moreeb Dune logo, copied from the website's header (web/index.html), drawn in white for the red page.
const LiwaLogo = forwardRef<SVGSVGElement, { className?: string }>(function LiwaLogo({ className }, ref) {
  return (
    <svg ref={ref} className={`liwa-logo ${className ?? ""}`} viewBox="50 270 640 220" aria-hidden="true">
      <defs>
        <mask id="lg-frame-mask" maskUnits="userSpaceOnUse" x="0" y="200" width="760" height="360">
          <path pathLength={1} d="M75.5 295.5 L665.5 316.8 L665.5 437 L75.5 476 Z" fill="none" stroke="#fff" strokeWidth="44" strokeLinejoin="round" />
        </mask>
      </defs>
      <path d="M63.0 312.0 Q63 282 93.0 283.3 L641.0 306.7 Q671 308 671.0 338.0 L671.0 414.0 Q671 444 641.1 446.3 L92.9 487.7 Q63 490 63.0 460.0 Z M88.0 323.0 Q88 309 102.0 309.4 L646.0 325.2 Q660 325.6 660.0 339.6 L660.0 416.0 Q660 430 646.0 430.8 L102.0 461.2 Q88 462 88.0 448.0 Z"
        fill="#fff" fillRule="evenodd" mask="url(#lg-frame-mask)" />
      <g fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
        <path strokeWidth="30" d="M123 335 V430 H178" />
        <path strokeWidth="27" d="M217 332 V430" />
        <path strokeWidth="23" d="M257 334 L276 424 L310 342 L342 424 L360 334" />
        <path strokeWidth="21" d="M381 427 L405.4 340 Q412 326 419.5 340 L459 468" />
        <path strokeWidth="27" strokeLinecap="butt" d="M389 397 H437" />
      </g>
      <g fill="#fff" fontFamily="Fredoka, 'Arial Rounded MT Bold', system-ui, sans-serif" fontWeight="700" textAnchor="middle" fontSize="64">
        <g transform="translate(479 396) scale(1.2 1.2)"><text>2</text></g>
        <g transform="translate(530 396) scale(1.2 1.2)"><text>0</text></g>
        <g transform="translate(576 396) scale(1.2 1.2)"><text>2</text></g>
        <g transform="translate(624 396) scale(1.2 1.2)"><text>6</text></g>
        <text x="558" y="428" fontSize="30" fontWeight="600" textLength="170" lengthAdjust="spacingAndGlyphs">MOREEB DUNE</text>
      </g>
    </svg>
  );
});

export default LiwaLogo;
