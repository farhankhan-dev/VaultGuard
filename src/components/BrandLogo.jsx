/**
 * Renders the VaultGuard shield emblem inline before brand headings.
 */
export default function BrandLogo({ className = 'w-8 h-8' }) {
  return (
    <img
      src="/logo.png"
      alt=""
      aria-hidden="true"
      className={`shrink-0 object-contain select-none ${className}`}
    />
  );
}
