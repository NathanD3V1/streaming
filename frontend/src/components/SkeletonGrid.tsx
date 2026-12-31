interface SkeletonGridProps {
  count?: number;
  label: string;
}

/** Skeleton de grade de cards, igual em catálogo, busca e animes. */
export default function SkeletonGrid({ count = 18, label }: SkeletonGridProps) {
  return (
    <div
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8"
      aria-label={label}
      aria-busy="true"
      role="status"
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="aspect-[2/3] animate-pulse rounded-xl bg-white/10" aria-hidden="true" />
      ))}
    </div>
  );
}
