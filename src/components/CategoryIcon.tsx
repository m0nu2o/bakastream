import { Film } from 'lucide-react';
import { CATEGORY_VISUALS } from '@/lib/categoryMeta';

export function CategoryIcon({
  id,
  size = 15,
  className,
}: {
  id: string;
  size?: number;
  className?: string;
}) {
  const Icon = CATEGORY_VISUALS[id]?.icon ?? Film;
  return <Icon size={size} className={className} />;
}
