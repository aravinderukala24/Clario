import { useEffect, useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';

export function CursorGlow() {
  const { reducedMotion } = useTheme();
  const [pos, setPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: -200,
    y: -200,
    visible: false,
  });

  useEffect(() => {
    if (reducedMotion) return;
    if (typeof window === 'undefined' || !window.matchMedia('(pointer: fine)').matches) return;

    const onMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY, visible: true });
    };
    const onLeave = () => {
      setPos((p) => ({ ...p, visible: false }));
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [reducedMotion]);

  if (reducedMotion || !pos.visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      <div
        style={{
          transform: `translate3d(${pos.x - 160}px, ${pos.y - 160}px, 0)`,
        }}
        className="h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.14)_0%,rgba(6,182,212,0.06)_45%,transparent_70%)] transition-transform duration-75 ease-out"
      />
    </div>
  );
}
