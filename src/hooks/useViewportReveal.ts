import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

/**
 * Lightweight viewport entrance hook using IntersectionObserver (fires once).
 * Defaults immediately to visible when reduced-motion is preferred or IntersectionObserver
 * is unavailable so content is never trapped invisible.
 */
export function useViewportReveal<T extends HTMLElement = HTMLElement>(threshold = 0.14) {
  const ref = useRef<T | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [visible, setVisible] = useState<boolean>(
    () => reducedMotion || typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [reducedMotion, threshold]);

  return { ref, visible, reducedMotion };
}
