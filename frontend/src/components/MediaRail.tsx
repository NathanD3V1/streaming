import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

interface MediaRailProps {
  children: ReactNode;
  /** Nome da fileira, usado nos rótulos das setas. */
  label: string;
}

/**
 * Fileira horizontal de cards.
 * No celular continua sendo swipe; no desktop (telas largas com mouse)
 * aparecem setas nas laterais para navegar sem arrastar.
 */
export default function MediaRail({ children, label }: MediaRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateArrows = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    setCanScrollLeft(rail.scrollLeft > 8);
    setCanScrollRight(rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateArrows();
    const rail = railRef.current;
    if (!rail) return;
    const observer = new ResizeObserver(updateArrows);
    observer.observe(rail);
    window.addEventListener('resize', updateArrows);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateArrows);
    };
  }, [updateArrows, children]);

  const scrollRail = (direction: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: direction * rail.clientWidth * 0.8, behavior: 'smooth' });
  };

  const arrowClass =
    'absolute top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white shadow-lg shadow-black/50 backdrop-blur transition-all hover:border-amber-400/60 hover:bg-black/90 hover:text-amber-300 lg:flex';

  return (
    <div className="group/rail relative">
      <div
        ref={railRef}
        onScroll={updateArrows}
        className="no-scrollbar flex gap-3 overflow-x-auto scroll-smooth py-2 sm:gap-4"
      >
        {children}
      </div>

      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollRail(-1)}
          aria-label={`Voltar em ${label}`}
          className={`${arrowClass} -left-3 opacity-0 focus-visible:opacity-100 group-hover/rail:opacity-100`}
        >
          <ChevronLeft size={22} />
        </button>
      )}
      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollRail(1)}
          aria-label={`Avançar em ${label}`}
          className={`${arrowClass} -right-3 opacity-0 focus-visible:opacity-100 group-hover/rail:opacity-100`}
        >
          <ChevronRight size={22} />
        </button>
      )}
    </div>
  );
}
