'use client';

import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: { value: number; label: string; positive?: boolean };
  className?: string;
  colorClass?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  className,
  colorClass = 'bg-blue-50 text-blue-600',
}: StatCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-gray-200 bg-white p-6 shadow-sm flex flex-col gap-4',
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium text-gray-500">{title}</span>
          <span className="text-3xl font-bold text-gray-900">{value}</span>
        </div>
        {icon && (
          <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg', colorClass)}>
            {icon}
          </div>
        )}
      </div>
      {(subtitle || trend) && (
        <div className="flex items-center justify-between text-sm">
          {subtitle && <span className="text-gray-500">{subtitle}</span>}
          {trend && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 font-medium',
                trend.positive !== false ? 'text-green-600' : 'text-red-600',
              )}
            >
              {trend.positive !== false ? '↑' : '↓'} {trend.value} {trend.label}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
