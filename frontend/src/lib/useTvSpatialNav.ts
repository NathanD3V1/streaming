import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

type Direction = 'up' | 'down' | 'left' | 'right';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function getFocusableElements(): HTMLElement[] {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return nodes.filter((el) => {
    if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  });
}

function findBestCandidate(current: HTMLElement, dir: Direction, candidates: HTMLElement[]): HTMLElement | null {
  const cur = current.getBoundingClientRect();
  const cx = cur.left + cur.width / 2;
  const cy = cur.top + cur.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of candidates) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const ex = r.left + r.width / 2;
    const ey = r.top + r.height / 2;
    const dx = ex - cx;
    const dy = ey - cy;

    let primary = 0;
    let secondary = 0;

    switch (dir) {
      case 'right':
        if (dx <= 4) continue;
        primary = dx;
        secondary = Math.abs(dy);
        break;
      case 'left':
        if (dx >= -4) continue;
        primary = -dx;
        secondary = Math.abs(dy);
        break;
      case 'down':
        if (dy <= 4) continue;
        primary = dy;
        secondary = Math.abs(dx);
        break;
      case 'up':
        if (dy >= -4) continue;
        primary = -dy;
        secondary = Math.abs(dx);
        break;
    }

    const score = primary + secondary * 2.8;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}

function centerElementInViewport(el: HTMLElement, instant: boolean) {
  el.focus({ preventScroll: true });
  el.scrollIntoView({
    behavior: instant ? 'auto' : 'smooth',
    block: 'center',
    inline: 'center',
  });
}

export function useTvSpatialNav() {
  const location = useLocation();

  // Posiciona foco inicial limpo ao trocar de tela no modo TV (sem rolar o topo para fora da tela)
  useEffect(() => {
    if (!document.documentElement.classList.contains('is-tv')) return;
    const timer = window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (!document.activeElement || document.activeElement === document.body) {
        const candidates = getFocusableElements();
        const first = candidates.find((el) => !el.closest('header')) ?? candidates[0];
        if (first) first.focus({ preventScroll: true });
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const keyMap: Record<string, Direction> = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const dir = keyMap[e.key];
      if (!dir) return;

      const active = document.activeElement as HTMLElement | null;
      const tag = active?.tagName;

      if ((tag === 'INPUT' || tag === 'TEXTAREA') && (dir === 'left' || dir === 'right')) {
        return;
      }
      if (tag === 'SELECT' && (dir === 'up' || dir === 'down')) {
        return;
      }

      const candidates = getFocusableElements();
      if (candidates.length === 0) return;

      e.preventDefault();

      if (!active || active === document.body || !candidates.includes(active)) {
        const first = candidates.find((el) => !el.closest('header')) ?? candidates[0];
        centerElementInViewport(first, e.repeat);
        return;
      }

      const next = findBestCandidate(active, dir, candidates);
      if (next) {
        centerElementInViewport(next, e.repeat);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
