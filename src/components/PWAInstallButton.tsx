import { Download, Share, Smartphone, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { usePWAInstall } from '../utils/network';

interface PWAInstallButtonProps {
  variant?: 'drawer' | 'compact';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showInstallAnimation, setShowInstallAnimation] = useState(false);

  useEffect(() => {
    if (!showInstallAnimation) return;
    const timer = window.setTimeout(() => {
      setShowInstallAnimation(false);
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [showInstallAnimation]);

  if (isInstalled && !showInstallAnimation) {
    return null;
  }

  if (!isInstallable && !isIOS && !showInstallAnimation) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      const accepted = await install().catch(() => false);
      if (accepted) {
        setShowInstallAnimation(true);
      }
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {!isInstalled &&
        (variant === 'drawer' ? (
          <button
            type="button"
            onClick={() => void handleAction()}
            className="w-full min-h-[46px] px-3 py-2.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-amber-200 truncate">
                  {isInstallable
                    ? 'Install App (Offline)'
                    : 'Install on iPhone / iPad'}
                </span>
                <span className="block text-[11px] text-amber-100/70 truncate">
                  Open fast without internet
                </span>
              </span>
            </span>
            <Download
              className="w-4 h-4 text-amber-300 shrink-0"
              aria-hidden="true"
            />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleAction()}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer shrink-0 transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{isInstallable ? 'Install App' : 'Install on iOS'}</span>
          </button>
        ))}

      {/* Animated logo confirmation popup shown ONLY when downloading/installing */}
      {showInstallAnimation && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Installing BHARTEA.600K"
        >
          <div className="w-full max-w-xs rounded-3xl bg-[#0B0E18] border border-amber-400/40 p-6 text-center space-y-4 shadow-2xl">
            <div className="mx-auto w-24 h-24 rounded-3xl bg-black border border-amber-400/35 p-1.5 shadow-[0_0_28px_rgba(251,191,36,0.28)]">
              <img
                src="/icon.svg"
                alt="BHARTEA.600K App Icon"
                className="w-full h-full rounded-2xl object-contain"
              />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">
                Installing BHARTEA.600K...
              </h3>
              <p className="text-xs text-slate-300">
                App logo Home Screen par setup ho raha hai.
              </p>
            </div>
          </div>
        </div>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install on iPhone or iPad"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#0D1326] border border-amber-400/35 p-5 shadow-2xl space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icon.svg"
                  alt="BHARTEA.600K App Icon"
                  className="w-11 h-11 rounded-xl bg-black border border-white/15 shrink-0"
                />
                <h3 className="text-base font-bold text-white">
                  Install on iPhone / iPad
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close instructions"
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed list-decimal list-inside">
              <li>
                Tap the{' '}
                <span className="inline-flex items-center gap-1 text-white font-semibold">
                  <Share
                    className="w-3.5 h-3.5 text-sky-300"
                    aria-hidden="true"
                  />
                  Share
                </span>{' '}
                button in Safari toolbar.
              </li>
              <li>
                Scroll down and tap{' '}
                <strong className="text-amber-300">Add to Home Screen</strong>.
              </li>
              <li>
                Open <strong className="text-white">BHARTEA.600K</strong> from
                your home screen anytime — even without internet.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[40px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
