import {
  BarChart3,
  Bookmark,
  BookOpen,
  ClipboardCheck,
  Clock,
  FileText,
  Home,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import React, { memo, useEffect, useState } from 'react';
import { getSubjectMetaById, SUBJECT_META } from '../data/subjectMeta';
import { ActiveRoute, SubjectDomain, SubjectId } from '../types';

interface SubjectSideDrawerProps {
  isOpen: boolean;
  subjectId: SubjectId;
  isPyq?: boolean;
  onClose: () => void;
  onNavigate: (route: ActiveRoute) => void;
}

const DOMAIN_DOT: Record<SubjectDomain, string> = {
  physics: 'bg-blue-400',
  chemistry: 'bg-emerald-400',
  mathematics: 'bg-orange-400',
};

const DOMAIN_ACTIVE_CARD: Record<SubjectDomain, string> = {
  physics: 'bg-blue-500/15 border-blue-400/60 text-blue-200',
  chemistry: 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200',
  mathematics: 'bg-orange-500/15 border-orange-400/60 text-orange-200',
};

export const SubjectSideDrawer: React.FC<SubjectSideDrawerProps> = memo(
  ({ isOpen, subjectId, isPyq = false, onClose, onNavigate }) => {
    const [mounted, setMounted] = useState(isOpen);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
      if (isOpen) {
        setMounted(true);
        let raf2 = 0;
        const raf1 = window.requestAnimationFrame(() => {
          raf2 = window.requestAnimationFrame(() => {
            setVisible(true);
          });
        });
        return () => {
          window.cancelAnimationFrame(raf1);
          window.cancelAnimationFrame(raf2);
        };
      }
      setVisible(false);
      const timer = window.setTimeout(() => setMounted(false), 160);
      return () => window.clearTimeout(timer);
    }, [isOpen]);

    useEffect(() => {
      if (!isOpen) return;
      const handleKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKey);
      return () => window.removeEventListener('keydown', handleKey);
    }, [isOpen, onClose]);

    if (!mounted) return null;

    const currentSubject = getSubjectMetaById(subjectId);

    const handleGo = (route: ActiveRoute) => {
      onClose();
      onNavigate(route);
    };

    const handleSelectSubject = (targetId: SubjectId) => {
      handleGo({
        view: isPyq ? 'pyq-subject' : 'subject',
        subjectId: targetId,
      });
    };

    const quickLinks: {
      label: string;
      route: ActiveRoute;
      Icon: React.FC<{ className?: string }>;
      iconClass: string;
    }[] = [
      {
        label: 'Home',
        route: { view: 'home' },
        Icon: Home,
        iconClass: 'text-amber-300',
      },
      {
        label: isPyq ? 'Chapters' : 'PYQ Bank',
        route: {
          view: isPyq ? 'subject' : 'pyq-subject',
          subjectId,
        },
        Icon: isPyq ? BookOpen : FileText,
        iconClass: 'text-violet-300',
      },
      {
        label: 'Bookmarks',
        route: { view: 'bookmark' },
        Icon: Bookmark,
        iconClass: 'text-cyan-300',
      },
      {
        label: 'Analysis',
        route: { view: 'analysis' },
        Icon: BarChart3,
        iconClass: 'text-emerald-300',
      },
      {
        label: 'History',
        route: { view: 'history' },
        Icon: Clock,
        iconClass: 'text-rose-300',
      },
      {
        label: 'Upload Notes',
        route: { view: 'classroom' },
        Icon: Sparkles,
        iconClass: 'text-indigo-300',
      },
      {
        label: 'CBT Tests',
        route: { view: 'test' },
        Icon: ClipboardCheck,
        iconClass: 'text-sky-300',
      },
      {
        label: 'Store',
        route: { view: 'store' },
        Icon: ShoppingBag,
        iconClass: 'text-amber-200',
      },
    ];

    return (
      <div
        className="fixed inset-0 z-50 flex justify-end"
        role="dialog"
        aria-modal="true"
        aria-label="Subject Side Navigation Bar"
      >
        {/* Subtle Non-Blurred Backdrop */}
        <div
          className={`fixed inset-0 bg-black/35 transition-opacity duration-[140ms] ease-out ${
            visible ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={onClose}
        />

        {/* Fast Slide-In Side Navigation Bar From Right to Left Covering 40% Screen Width — Distinct Ocean-Teal Color */}
        <aside
          className={`relative z-10 w-[40vw] min-w-[40%] max-w-[40%] h-full bg-gradient-to-b from-[#0E2E3B] via-[#0B242E] to-[#081B23] border-l-2 border-teal-400/80 shadow-[-12px_0_36px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden transform-gpu transition-[transform,opacity] duration-[150ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
            visible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-95'
          }`}
        >
          {/* Drawer Header */}
          <div className="px-2.5 sm:px-4 py-3 bg-gradient-to-br from-[#133E4F] via-[#0E2F3D] to-[#09212B] border-b border-teal-400/40 flex items-center justify-between gap-1.5 shrink-0">
            <div className="min-w-0">
              <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-300/90 truncate">
                {isPyq ? 'PYQ Menu' : 'Subject Menu'}
              </div>
              <div className="text-xs sm:text-sm font-extrabold text-white truncate mt-0.5">
                {currentSubject.name}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Subject Side Navigation"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <X className="w-4 h-4 sm:w-4.5 sm:h-4.5" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-2 sm:px-3 py-3 space-y-4">
            {/* All Subjects Switcher */}
            <section aria-label="Switch Subject" className="space-y-1.5">
              <h2 className="px-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-300/85">
                Subjects
              </h2>
              <div className="space-y-1">
                {SUBJECT_META.map((subject) => {
                  const isActive = subject.id === subjectId;
                  return (
                    <button
                      key={subject.id}
                      type="button"
                      onClick={() => handleSelectSubject(subject.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full min-h-[38px] px-2 sm:px-2.5 py-1.5 rounded-xl border text-left flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        isActive
                          ? DOMAIN_ACTIVE_CARD[subject.domain]
                          : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/8 text-slate-200'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${DOMAIN_DOT[subject.domain]}`}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] sm:text-xs font-semibold leading-tight break-words min-w-0">
                        {subject.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Quick Navigation Links */}
            <section
              aria-label="Quick Navigation"
              className="space-y-1.5 pt-3 border-t border-white/10"
            >
              <h2 className="px-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-300/85">
                Navigate
              </h2>
              <div className="space-y-1">
                {quickLinks.map(({ label, route, Icon, iconClass }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleGo(route)}
                    className="w-full min-h-[38px] px-2 sm:px-2.5 py-1.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.08] border border-transparent hover:border-white/10 text-left flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <Icon
                      className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${iconClass}`}
                      aria-hidden="true"
                    />
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-100 truncate">
                      {label}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </aside>
      </div>
    );
  }
);

SubjectSideDrawer.displayName = 'SubjectSideDrawer';
