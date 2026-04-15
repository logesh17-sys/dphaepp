import { UserRole } from '@/types';

interface UserAvatarProps {
  name: string;
  role: UserRole;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.replace(/^Dr\.?\s*/i, '').trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return (parts[0]?.[0] || '?').toUpperCase();
}

const sizeClasses = {
  sm: 'w-7 h-7 text-[10px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-12 h-12 text-sm',
};

export function UserAvatar({ name, role, size = 'md', className = '' }: UserAvatarProps) {
  const initials = getInitials(name);
  const colorClasses =
    role === 'doctor'
      ? 'bg-primary/15 text-primary border-primary/20'
      : 'bg-accent/15 text-accent border-accent/20';

  return (
    <div
      className={`${sizeClasses[size]} rounded-full ${colorClasses} border flex items-center justify-center font-semibold select-none shrink-0 ${className}`}
      title={name}
    >
      {initials}
    </div>
  );
}
