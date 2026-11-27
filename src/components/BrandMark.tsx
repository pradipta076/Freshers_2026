import { EVENT_CONFIG } from '../config/eventConfig';

interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center whitespace-nowrap shrink-0">
      <span
        className={`font-display font-bold tracking-tight gradient-headline ${
          compact ? 'text-lg' : 'text-xl'
        }`}
      >
        {EVENT_CONFIG.brand.name}
      </span>
    </span>
  );
}
