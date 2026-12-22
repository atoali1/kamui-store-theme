/** Round previous / next button shared by the Kamui carousels (mirrored in LTR by CSS). */
export function CarouselArrow({
  dir,
  label,
  disabled,
  onClick,
  className = 'kamui-rail__nav-btn',
}: {
  dir: 'prev' | 'next';
  label: string;
  disabled: boolean;
  onClick: () => void;
  /** Base class; `--prev` / `--next` is added to it. */
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`${className} ${className}--${dir}`}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={dir === 'prev' ? 'M9 18l6-6-6-6' : 'M15 18l-6-6 6-6'} />
      </svg>
    </button>
  );
}
