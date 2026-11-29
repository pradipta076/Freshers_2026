import { useRef, useState, type KeyboardEvent } from 'react';
import { Star } from 'lucide-react';
import { getRatingDescription } from '../utils/feedbackLogic';

interface StarRatingInputProps {
  id: string;
  label: string;
  value: number | null;
  onChange: (nextValue: number | null) => void;
  size?: 'lg' | 'sm';
  allowClear?: boolean;
  showDescription?: boolean;
  disabled?: boolean;
  required?: boolean;
  ariaLabelPrefix?: string;
}

const STARS = [1, 2, 3, 4, 5] as const;

export function StarRatingInput({
  id,
  label,
  value,
  onChange,
  size = 'lg',
  allowClear = false,
  showDescription = false,
  disabled = false,
  required = false,
  ariaLabelPrefix,
}: StarRatingInputProps) {
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeStar = hoveredStar ?? value ?? 0;
  const displayedDescription = getRatingDescription(hoveredStar ?? value);

  const handleSelect = (star: number) => {
    if (disabled) return;
    if (allowClear && value === star) {
      onChange(null);
      return;
    }
    onChange(star);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentStar: number) => {
    if (disabled) return;

    let nextFocusStar: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      nextFocusStar = Math.min(5, currentStar + 1);
      onChange(nextFocusStar);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      nextFocusStar = Math.max(1, currentStar - 1);
      onChange(nextFocusStar);
    } else if (event.key === 'Home') {
      event.preventDefault();
      nextFocusStar = 1;
      onChange(1);
    } else if (event.key === 'End') {
      event.preventDefault();
      nextFocusStar = 5;
      onChange(5);
    } else if ((event.key === 'Backspace' || event.key === 'Delete') && allowClear) {
      event.preventDefault();
      onChange(null);
    }

    if (nextFocusStar !== null) {
      buttonRefs.current[nextFocusStar - 1]?.focus();
    }
  };

  const buttonDimension = size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const iconDimension = size === 'lg' ? 'h-6 w-6' : 'h-[18px] w-[18px]';

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        id={id}
        role="group"
        aria-label={required ? `${label} (required)` : label}
        onMouseLeave={() => setHoveredStar(null)}
        className="inline-flex items-center gap-1"
      >
        {STARS.map((star, index) => {
          const filled = star <= activeStar;
          const isSelected = value === star;
          const starWord = star === 1 ? 'star' : 'stars';
          const buttonAriaLabel = ariaLabelPrefix
            ? `Rate ${ariaLabelPrefix} ${star} ${starWord}`
            : `Rate ${star} ${starWord}`;

          return (
            <button
              key={star}
              ref={(el) => {
                buttonRefs.current[index] = el;
              }}
              type="button"
              disabled={disabled}
              aria-label={buttonAriaLabel}
              aria-pressed={isSelected}
              onClick={() => handleSelect(star)}
              onMouseEnter={() => {
                if (!disabled) setHoveredStar(star);
              }}
              onFocus={() => {
                if (!disabled) setHoveredStar(null);
              }}
              onKeyDown={(e) => handleKeyDown(e, star)}
              className={`inline-flex ${buttonDimension} items-center justify-center rounded-lg transition-transform duration-150 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                disabled
                  ? 'cursor-not-allowed opacity-60'
                  : 'cursor-pointer hover:scale-110 motion-reduce:hover:scale-100'
              }`}
            >
              <Star
                aria-hidden="true"
                className={`${iconDimension} transition-colors duration-150 ${
                  filled
                    ? 'fill-[var(--accent-gold)] text-[var(--accent-gold)]'
                    : 'fill-transparent text-[var(--border-strong)] hover:text-[var(--accent-gold)]/70'
                }`}
              />
            </button>
          );
        })}
      </div>

      {showDescription && (
        <span
          aria-live="polite"
          className={`min-h-[20px] text-sm font-medium transition-colors ${
            displayedDescription
              ? 'text-[var(--accent-gold)]'
              : 'text-[var(--text-muted)]'
          }`}
        >
          {displayedDescription || 'Select a rating'}
        </span>
      )}
    </div>
  );
}
