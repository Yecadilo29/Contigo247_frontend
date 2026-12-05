import { cn } from '@/lib/utils';

type SpinnerSize = 'sm' | 'md' | 'lg';

const sizes: Record<SpinnerSize, string> = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-2',
  lg: 'h-12 w-12 border-[3px]',
};

interface SpinnerProps {
  size?: SpinnerSize;
  className?: string;
  centered?: boolean;
}

export function Spinner({ size = 'md', className, centered }: SpinnerProps) {
  const spinner = (
    <div
      role="status"
      aria-label="Cargando"
      className={cn(
        'animate-spin rounded-full border-gray-200 border-t-blue-600',
        sizes[size],
        className,
      )}
    />
  );

  if (centered) {
    return (
      <div className="flex items-center justify-center w-full py-12">
        {spinner}
      </div>
    );
  }

  return spinner;
}
