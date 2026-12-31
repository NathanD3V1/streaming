import { ArrowUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

export default function BackToTop() {
  const [visible, setVisible] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 700);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  if (!visible || pathname.startsWith('/player/')) return null;

  return (
    <button
      type="button"
      onClick={() => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      }}
      aria-label="Voltar ao topo"
      title="Voltar ao topo"
      className="fixed bottom-24 right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/50 bg-zinc-900/95 text-amber-300 shadow-xl shadow-black/50 backdrop-blur transition-colors hover:bg-amber-400 hover:text-black md:bottom-8 md:right-8"
    >
      <ArrowUp className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
