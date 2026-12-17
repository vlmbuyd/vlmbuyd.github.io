'use client';
export default function ToTop({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
      맨 위로 ↑
    </button>
  );
}
