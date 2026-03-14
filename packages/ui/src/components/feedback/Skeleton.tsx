import { cn } from '../../utils/cn';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Optional width (e.g. "100%", "80px") */
  width?: string | number;
  /** Optional height (e.g. "20px", 80) */
  height?: string | number;
}

export function Skeleton({ width, height, className, style, ...props }: SkeletonProps) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-japhub-md bg-neutral-200',
        className
      )}
      style={{
        width: width ?? undefined,
        height: height ?? undefined,
        ...style,
      }}
      aria-hidden
      {...props}
    />
  );
}
