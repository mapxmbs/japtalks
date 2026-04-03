import clsx from 'clsx';

interface AvatarProps {
  src?: string | null;
  alt?: string;
  initials?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  style?: React.CSSProperties;
}

const sizeClasses = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

export function Avatar({ src, alt = '', initials, size = 'md', className, style }: AvatarProps) {
  const displayInitials = initials ?? (alt ? alt.slice(0, 2).toUpperCase() : '?');

  return (
    <span
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-full overflow-hidden bg-zinc-200 text-zinc-700 font-medium',
        sizeClasses[size],
        className
      )}
      role="img"
      aria-label={alt || undefined}
      style={style}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        <span>{displayInitials}</span>
      )}
    </span>
  );
}
