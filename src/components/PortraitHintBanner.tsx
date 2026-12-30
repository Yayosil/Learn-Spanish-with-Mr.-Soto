import { useEffect, useState } from 'react';
import { Smartphone, X } from 'lucide-react';

interface PortraitHintBannerProps {
  englishSubtitles: boolean;
}

export function PortraitHintBanner({ englishSubtitles }: PortraitHintBannerProps) {
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const check = () => {
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 768;
      setIsPortraitMobile(portrait);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (!isPortraitMobile || dismissed) return null;

  return (
    <div
      role="status"
      className="fixed top-12 left-3 right-3 z-40 flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg bg-[#2c211a]/95 text-[#f7eee0] border border-[#c99558] shadow-lg text-xs"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Smartphone className="w-4 h-4 text-[#e6b667] rotate-90 shrink-0" />
        <div className="min-w-0">
          <p className="font-medium leading-snug">
            Gira el móvil a modo horizontal para disfrutar mejor el escenario 3D.
          </p>
          {englishSubtitles && (
            <p className="text-[11px] text-[#cbb89e] italic">
              Rotate your phone to landscape for the best 3D view (you can keep playing either way).
            </p>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Cerrar aviso de orientación"
        className="p-1 rounded hover:bg-[#423228] text-[#e6d6c1] shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
