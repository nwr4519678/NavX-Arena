import { useEffect } from 'react';
import { PaintTool } from '../../domain/models/types';

interface ShortcutOptions {
  disabled: boolean;
  onSelectTool: (tool: PaintTool) => void;
  onEscape: () => void;
}

/**
 * Global keyboard shortcuts for Map Painter tools (S, G, 1, 5, B) and Escape.
 */
export function useKeyboardShortcuts({ disabled, onSelectTool, onEscape }: ShortcutOptions) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEscape();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || disabled) return;

      const k = e.key.toLowerCase();
      if (k === 's') onSelectTool('start');
      else if (k === 'g') onSelectTool('goal');
      else if (k === '1') onSelectTool('open');
      else if (k === '5') onSelectTool('traffic');
      else if (k === 'b') onSelectTool('blocked');
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, onSelectTool, onEscape]);
}
