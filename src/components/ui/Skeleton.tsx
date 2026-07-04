interface SkeletonProps {
  width?: string;
  height?: string;
  rounded?: string;
  className?: string;
}

export function Skeleton({ width = '100%', height = '1rem', rounded = 'rounded', className = '' }: SkeletonProps) {
  return (
    <div
      className={`bg-surface animate-shimmer ${rounded} ${className}`}
      style={{
        width,
        height,
        background: 'linear-gradient(90deg, #1C2030 25%, #252A3D 50%, #1C2030 75%)',
        backgroundSize: '200% 100%',
      }}
    />
  );
}
