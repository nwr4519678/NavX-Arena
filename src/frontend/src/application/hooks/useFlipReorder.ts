import { useLayoutEffect, useRef } from 'react';

/**
 * Reusable FLIP (First-Last-Invert-Play) hook that smoothly animates
 * horizontal/vertical grid card reordering using GPU-accelerated translate3d.
 */
export function useFlipReorder(keys: readonly string[]) {
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const prevRectsRef = useRef<Record<string, DOMRect>>({});
  const orderKey = keys.join(',');

  useLayoutEffect(() => {
    const prevRects = prevRectsRef.current;
    const nextRects: Record<string, DOMRect> = {};

    keys.forEach((key) => {
      const el = itemRefs.current[key];
      if (!el) return;
      const next = el.getBoundingClientRect();
      nextRects[key] = next;

      const prev = prevRects[key];
      if (prev) {
        const dx = prev.left - next.left;
        const dy = prev.top - next.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          el.style.transition = 'none';
          el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
          void el.getBoundingClientRect();
          el.style.transition = 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1)';
          el.style.transform = 'translate3d(0, 0, 0)';
        }
      }
    });

    prevRectsRef.current = nextRects;
  }, [orderKey]);

  const registerRef = (key: string) => (el: HTMLDivElement | null) => {
    itemRefs.current[key] = el;
  };

  return { registerRef };
}
