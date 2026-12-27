import {
  ArrowRight,
  BarChart3,
  Bookmark,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Eye,
  EyeOff,
  Gift,
  GraduationCap,
  LayoutGrid,
  Lock,
  MessageSquareHeart,
  Pencil,
  RefreshCw,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import React, { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SUBJECT_META } from '../data/subjectMeta';
import {
  ActiveRoute,
  AppProgressState,
  ExamTarget,
  SubjectId,
  UserProfile,
} from '../types';
import { useNetworkState, useOfflineReadiness } from '../utils/network';
import { compressProfilePhotoFile } from '../utils/storage';
import {
  ADMIN_PANEL_PIN_MAX_LENGTH,
  useAdminFloatingEnabled,
  verifyAdminPanelPin,
} from './FloatingSectionAdminButton';
import { PWAInstallButton } from './PWAInstallButton';

interface QuickMenuDrawerProps {
  isOpen: boolean;
  progress: AppProgressState;
  onClose: () => void;
  onNavigate: (route: ActiveRoute) => void;
  onChangeExamTarget: (target: ExamTarget) => void;
  onUpdateProfile: (profile: UserProfile) => void;
}

const EXAM_OPTIONS: ExamTarget[] = ['IIT JEE', 'JEE Main', 'JEE Advanced'];

const DOMAIN_BADGE: Record<'physics' | 'chemistry' | 'mathematics', string> = {
  physics: 'bg-blue-500/15 text-blue-300 border-blue-400/40',
  chemistry: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
  mathematics: 'bg-orange-500/15 text-orange-300 border-orange-400/40',
};

export const QuickMenuDrawer: React.FC<QuickMenuDrawerProps> = memo(
  ({
    isOpen,
    progress,
    onClose,
    onNavigate,
    onChangeExamTarget,
    onUpdateProfile,
  }) => {
    const [mounted, setMounted] = useState(isOpen);
    const [visible, setVisible] = useState(false);
    const [examPickerOpen, setExamPickerOpen] = useState(false);
    const [subjectsOpen, setSubjectsOpen] = useState(false);
    const [editingProfile, setEditingProfile] = useState(false);
    const [nameDraft, setNameDraft] = useState(progress.userProfile.name);
    const [taglineDraft, setTaglineDraft] = useState(
      progress.userProfile.tagline || ''
    );
    const [avatarDraft, setAvatarDraft] = useState<string | undefined>(
      progress.userProfile.avatarDataUrl
    );
    const [googleHintVisible, setGoogleHintVisible] = useState(false);
    const photoInputRef = useRef<HTMLInputElement | null>(null);
    const { isOnline } = useNetworkState();
    const [adminFloatingEnabled, setAdminFloatingEnabled] =
      useAdminFloatingEnabled();
    const [adminPinModalOpen, setAdminPinModalOpen] = useState(false);
    const [adminPinInput, setAdminPinInput] = useState('');
    const [adminPinShow, setAdminPinShow] = useState(false);
    const [adminPinError, setAdminPinError] = useState<string | null>(null);
    const [adminPinVerified, setAdminPinVerified] = useState(false);
    const adminPinInputRef = useRef<HTMLInputElement | null>(null);
    const {
      isOfflineReady,
      allScreensWarmed,
      isPreparing,
      prepareAllScreensOffline,
    } = useOfflineReadiness();

    useEffect(() => {
      setNameDraft(progress.userProfile.name);
      setTaglineDraft(progress.userProfile.tagline || '');
      setAvatarDraft(progress.userProfile.avatarDataUrl);
    }, [
      progress.userProfile.name,
      progress.userProfile.tagline,
      progress.userProfile.avatarDataUrl,
    ]);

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
      setExamPickerOpen(false);
      setEditingProfile(false);
      setGoogleHintVisible(false);
      setAdminPinModalOpen(false);
      setAdminPinInput('');
      setAdminPinError(null);
      setAdminPinVerified(false);
      setAdminPinShow(false);
      const timer = window.setTimeout(() => setMounted(false), 260);
      return () => window.clearTimeout(timer);
    }, [isOpen]);

    useEffect(() => {
      if (!isOpen) return;
      const handleKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          if (adminPinModalOpen) {
            setAdminPinModalOpen(false);
            setAdminPinInput('');
            setAdminPinError(null);
            setAdminPinVerified(false);
            setAdminPinShow(false);
          } else {
            onClose();
          }
        }
      };
      window.addEventListener('keydown', handleKey);
      return () => window.removeEventListener('keydown', handleKey);
    }, [isOpen, adminPinModalOpen, onClose]);

    useEffect(() => {
      if (adminPinModalOpen && !adminPinVerified) {
        const timer = window.setTimeout(() => {
          adminPinInputRef.current?.focus();
        }, 60);
        return () => window.clearTimeout(timer);
      }
      return undefined;
    }, [adminPinModalOpen, adminPinVerified]);

    if (!mounted) return null;

    const go = (route: ActiveRoute) => {
      onNavigate(route);
      onClose();
    };

    const openSubject = (subjectId: SubjectId) => {
      go({ view: 'subject', subjectId });
    };

    const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      const compressed = await compressProfilePhotoFile(file);
      if (compressed) {
        setAvatarDraft(compressed);
      }
    };

    const handleOpenEdit = () => {
      setNameDraft(progress.userProfile.name);
      setTaglineDraft(progress.userProfile.tagline || '');
      setAvatarDraft(progress.userProfile.avatarDataUrl);
      setEditingProfile(true);
    };

    const handleCancelEdit = () => {
      setNameDraft(progress.userProfile.name);
      setTaglineDraft(progress.userProfile.tagline || '');
      setAvatarDraft(progress.userProfile.avatarDataUrl);
      setEditingProfile(false);
    };

    const handleSaveProfile = (e: React.FormEvent) => {
      e.preventDefault();
      const cleanedName = nameDraft.trim() || 'IIT JEE Aspirant';
      const cleanedTagline = taglineDraft.trim().slice(0, 100);
      onUpdateProfile({
        ...progress.userProfile,
        name: cleanedName,
        tagline: cleanedTagline,
        avatarDataUrl: avatarDraft,
      });
      setEditingProfile(false);
    };

    const connectedGoogleEmail = progress.userProfile.googleEmail?.trim();

    return (
      <div
        className="fixed inset-0 z-50 flex"
        role="dialog"
        aria-modal="true"
        aria-label="Profile and Side Navigation Drawer"
      >
        {/* Subtle Non-Blurred Backdrop */}
        <div
          className={`fixed inset-0 bg-black/40 transition-opacity duration-200 ease-out ${
            visible ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={onClose}
        />

        {/* Smooth Slide-In Drawer From Left to Right */}
        <aside
          className={`relative z-10 w-[88%] max-w-sm bg-gradient-to-b from-[#16244D] via-[#121D40] to-[#0E1734] border-r-2 border-cyan-400/75 h-full overflow-y-auto flex flex-col shadow-[12px_0_36px_rgba(0,0,0,0.6)] transform-gpu transition-[transform,opacity] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
            visible ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-95'
          }`}
        >
          {/* Profile Header Card */}
          <div className="p-4 bg-gradient-to-br from-[#1F3268] via-[#172650] to-[#111C3E] border-b border-cyan-400/35 space-y-3">
            {/* Top Corner Controls: Icon-Only Pencil (Left Corner) & Close Menu (Right Corner) */}
            <div className="flex items-center justify-between gap-2">
              {!editingProfile ? (
                <button
                  type="button"
                  onClick={handleOpenEdit}
                  title="Edit Profile"
                  aria-label="Edit Profile"
                  className="w-9 h-9 -ml-1 rounded-xl bg-white/5 hover:bg-white/10 text-amber-300 flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 shrink-0"
                >
                  <Pencil className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <span aria-hidden="true" />
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Menu"
                className="w-9 h-9 -mr-1 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editingProfile ? (
              /* Unified Profile Editor: Photo + Name + Tagline all in one go */
              <form onSubmit={handleSaveProfile} className="space-y-3">
                <div className="flex items-center gap-3.5">
                  <div className="w-16 h-16 rounded-full ring-2 ring-amber-400/85 overflow-hidden bg-slate-800 shrink-0">
                    {avatarDraft ? (
                      <img
                        src={avatarDraft}
                        alt={nameDraft || 'Profile photo'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <svg
                        viewBox="0 0 64 64"
                        className="w-full h-full"
                        aria-hidden="true"
                      >
                        <defs>
                          <linearGradient id="drawerAvatarEditBg" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#E2E8F0" />
                            <stop offset="100%" stopColor="#94A3B8" />
                          </linearGradient>
                        </defs>
                        <rect width="64" height="64" fill="url(#drawerAvatarEditBg)" />
                        <path d="M12 64c2-12 10-18 20-18s18 6 20 18z" fill="#0F172A" />
                        <rect x="27" y="38" width="10" height="10" rx="4" fill="#F1C2A0" />
                        <ellipse cx="32" cy="30" rx="11" ry="12" fill="#F6D0B1" />
                        <path
                          d="M19 25c0-9 6-15 13-15s13 6 13 15c-3-3-8-4-13-4s-10 1-13 4z"
                          fill="#1E293B"
                        />
                        <ellipse cx="32" cy="19" rx="16" ry="3.5" fill="#0F172A" />
                        <circle cx="28" cy="29" r="1.4" fill="#1E293B" />
                        <circle cx="36" cy="29" r="1.4" fill="#1E293B" />
                        <path
                          d="M28 34c2 2 6 2 8 0"
                          fill="none"
                          stroke="#8D5524"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                      <span>Change Photo</span>
                    </button>

                    {avatarDraft && (
                      <button
                        type="button"
                        onClick={() => setAvatarDraft(undefined)}
                        aria-label="Remove profile photo"
                        className="h-9 px-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-bold text-rose-200 inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoPick}
                    className="hidden"
                  />
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-300">
                    Apna Naam
                  </span>
                  <input
                    type="text"
                    maxLength={40}
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder="Apna naam likhein..."
                    className="w-full h-10 px-3 rounded-xl bg-[#091022] border border-cyan-400/35 focus:border-amber-400 focus:outline-none text-sm font-semibold text-white placeholder:text-slate-400"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-300">
                    Apna tagline
                  </span>
                  <input
                    type="text"
                    maxLength={100}
                    value={taglineDraft}
                    onChange={(e) => setTaglineDraft(e.target.value)}
                    placeholder="Apna tagline"
                    className="w-full h-10 px-3 rounded-xl bg-[#091022] border border-cyan-400/35 focus:border-amber-400 focus:outline-none text-xs font-medium text-white placeholder:text-slate-400"
                  />
                </label>

                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="submit"
                    className="flex-1 h-9 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                    <span>Save Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 font-semibold text-xs cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              /* Clean Stacked View: Photo on Top -> Name Below -> Tagline Below */
              <div className="space-y-3">
                <div className="flex justify-center">
                  <div className="w-20 h-20 rounded-full ring-2 ring-amber-400/90 shadow-[0_0_20px_rgba(251,191,36,0.28)] overflow-hidden bg-slate-800">
                    {progress.userProfile.avatarDataUrl ? (
                      <img
                        src={progress.userProfile.avatarDataUrl}
                        alt={progress.userProfile.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <svg
                        viewBox="0 0 64 64"
                        className="w-full h-full"
                        aria-hidden="true"
                      >
                        <defs>
                          <linearGradient id="drawerAvatarBg" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#E2E8F0" />
                            <stop offset="100%" stopColor="#94A3B8" />
                          </linearGradient>
                        </defs>
                        <rect width="64" height="64" fill="url(#drawerAvatarBg)" />
                        <path
                          d="M12 64c2-12 10-18 20-18s18 6 20 18z"
                          fill="#0F172A"
                        />
                        <rect x="27" y="38" width="10" height="10" rx="4" fill="#F1C2A0" />
                        <ellipse cx="32" cy="30" rx="11" ry="12" fill="#F6D0B1" />
                        <path
                          d="M19 25c0-9 6-15 13-15s13 6 13 15c-3-3-8-4-13-4s-10 1-13 4z"
                          fill="#1E293B"
                        />
                        <ellipse cx="32" cy="19" rx="16" ry="3.5" fill="#0F172A" />
                        <circle cx="28" cy="29" r="1.4" fill="#1E293B" />
                        <circle cx="36" cy="29" r="1.4" fill="#1E293B" />
                        <path
                          d="M28 34c2 2 6 2 8 0"
                          fill="none"
                          stroke="#8D5524"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}
                  </div>
                </div>

                {/* Name Directly Below Photo */}
                <div className="text-center">
                  <h2 className="text-lg font-bold text-white leading-snug truncate px-2">
                    {progress.userProfile.name}
                  </h2>
                </div>

                {/* Tagline Box Directly Below Name */}
                <div className="rounded-xl bg-[#090F20]/85 border border-cyan-400/25 px-3.5 py-2 text-center">
                  <p
                    className={`text-xs truncate ${
                      progress.userProfile.tagline?.trim()
                        ? 'font-semibold text-amber-200'
                        : 'font-medium text-slate-300/80'
                    }`}
                  >
                    {progress.userProfile.tagline?.trim() || 'Apna tagline'}
                  </p>
                </div>
              </div>
            )}

            {/* Continue with Google Option (Displays only email ID once signed in) */}
            <div>
              {connectedGoogleEmail ? (
                <div className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#090F20]/95 border border-emerald-400/35 flex items-center justify-center">
                  <span className="text-xs font-semibold text-slate-100 truncate">
                    {connectedGoogleEmail}
                  </span>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setGoogleHintVisible((prev) => !prev)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white hover:bg-slate-100 active:scale-[0.99] text-slate-900 font-bold text-xs flex items-center justify-center gap-2 shadow-[0_4px_12px_rgba(0,0,0,0.28)] transition-[transform,background-color] duration-150 cursor-pointer"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-4 h-4 shrink-0"
                      aria-hidden="true"
                    >
                      <path
                        fill="#EA4335"
                        d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-1.7H12z"
                      />
                      <path
                        fill="#34A853"
                        d="M3.2 7.3l3.2 2.4C7.3 7.6 9.5 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2 12 2 8.1 2 4.8 4.2 3.2 7.3z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M12 22c2.5 0 4.6-.8 6.2-2.3l-2.9-2.3c-.8.6-1.9 1-3.3 1-2.5 0-4.7-1.7-5.5-4.1l-3.2 2.5C4.9 19.9 8.2 22 12 22z"
                      />
                      <path
                        fill="#4285F4"
                        d="M21.6 12.2c0-.7-.1-1.2-.2-1.7H12v3.9h5.4c-.3 1.3-1.1 2.4-2.1 3l2.9 2.3c1.7-1.6 3.4-4 3.4-7.5z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </button>
                  {googleHintVisible && (
                    <p className="text-[11px] text-amber-200/90 text-center mt-1.5">
                      Google login abhi connect nahi hai — option jald activate hoga.
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Your Exam Interactive Selector */}
            <div className="mt-4">
              <button
                type="button"
                onClick={() => setExamPickerOpen((prev) => !prev)}
                aria-expanded={examPickerOpen}
                className="w-full min-h-[52px] px-3.5 py-2.5 rounded-xl bg-[#090F20]/90 hover:bg-[#0E1730] border border-amber-400/25 hover:border-amber-400/50 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-blue-500/15 border border-blue-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-slate-400 leading-tight">
                      Your Exam
                    </div>
                    <div className="text-sm font-bold text-white truncate mt-0.5">
                      {progress.examTarget}
                    </div>
                  </div>
                </div>
                <ArrowRight
                  className={`w-4 h-4 text-amber-300 shrink-0 transition-transform duration-150 ${
                    examPickerOpen ? 'rotate-90' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {examPickerOpen && (
                <div
                  role="listbox"
                  aria-label="Choose Your Exam Target"
                  className="mt-2 grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#070B16] border border-white/10"
                >
                  {EXAM_OPTIONS.map((opt) => {
                    const active = progress.examTarget === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          onChangeExamTarget(opt);
                          setExamPickerOpen(false);
                        }}
                        className={`min-h-[38px] px-2 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="p-4 space-y-5 flex-1">
            {/* Study & Revision Section */}
            <section aria-label="Study and Bookmarks" className="space-y-1.5">
              <button
                type="button"
                onClick={() => go({ view: 'bookmark' })}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/8 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center shrink-0">
                    <Bookmark className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-white truncate">
                    Bookmark Questions
                  </span>
                </span>
                <span className="text-xs font-mono-tabular text-slate-400 shrink-0">
                  {progress.bookmarks.length > 0 ? progress.bookmarks.length : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={() => go({ view: 'analysis' })}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl hover:bg-white/[0.05] border border-transparent hover:border-white/10 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
                    <BarChart3 className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-slate-100 truncate">
                    Analysis
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => go({ view: 'history' })}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl hover:bg-white/[0.05] border border-transparent hover:border-white/10 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-300 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-slate-100 truncate">
                    History
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => go({ view: 'classroom' })}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl hover:bg-white/[0.05] border border-transparent hover:border-white/10 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-indigo-500/15 border border-indigo-400/30 text-amber-300 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-slate-100 truncate">
                    Bhartea Upload Space
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              </button>

              {/* Expandable Subject Directory */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setSubjectsOpen((prev) => !prev)}
                  aria-expanded={subjectsOpen}
                  className="w-full min-h-[46px] px-3 py-2.5 rounded-xl hover:bg-white/[0.05] border border-transparent hover:border-white/10 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-semibold text-slate-100 truncate">
                      Subject Directory · {SUBJECT_META.length}
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                      subjectsOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {subjectsOpen && (
                  <div className="mt-1.5 pl-2 space-y-1.5">
                    {SUBJECT_META.map((subject) => (
                      <button
                        key={subject.id}
                        type="button"
                        onClick={() => openSubject(subject.id)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${DOMAIN_BADGE[subject.domain]}`}
                          >
                            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">
                              {subject.name}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono-tabular">
                              {subject.chapterCount} Chapters
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Gift Card Section */}
            <section aria-label="Gift Card" className="space-y-1.5 pt-3 border-t border-white/10">
              <h3 className="text-xs font-semibold text-amber-300/90 px-3 pb-1">
                Gift Card
              </h3>

              <button
                type="button"
                onClick={() => go({ view: 'gift-cards' })}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl hover:bg-white/[0.05] border border-transparent hover:border-white/10 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
                    <Gift className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-slate-100 truncate">
                    Buy or Manage Gift Cards
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => go({ view: 'redeem-gift-card' })}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl hover:bg-white/[0.05] border border-transparent hover:border-white/10 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-rose-500/15 border border-rose-400/35 text-rose-300 flex items-center justify-center shrink-0">
                    <Ticket className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-slate-100 truncate">
                    Redeem a Gift Card
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              </button>
            </section>

            {/* App Section */}
            <section aria-label="App" className="space-y-1.5 pt-3 border-t border-white/10">
              <h3 className="text-xs font-semibold text-amber-300/90 px-3 pb-1">
                App
              </h3>

              <PWAInstallButton variant="drawer" />

              <button
                type="button"
                disabled={isPreparing || (!isOnline && !isOfflineReady)}
                onClick={() => {
                  if (isOnline && !isPreparing) {
                    prepareAllScreensOffline().catch(() => {});
                  }
                }}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer disabled:opacity-60"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                      isOfflineReady && allScreensWarmed
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                        : 'bg-cyan-500/15 border-cyan-400/35 text-cyan-300'
                    }`}
                  >
                    {isPreparing ? (
                      <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : isOfflineReady && allScreensWarmed ? (
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Download className="w-4 h-4" aria-hidden="true" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-100 truncate">
                      {isPreparing
                        ? 'Saving Study Screens...'
                        : allScreensWarmed
                          ? 'Offline Study Ready'
                          : 'Save All Screens Offline'}
                    </span>
                    <span className="block text-[11px] text-slate-400 truncate">
                      {allScreensWarmed
                        ? 'Notes, PYQs, Tests & PDFs work offline'
                        : isOnline
                          ? 'Tap to download all chapters & tests'
                          : 'Reconnect once to finish saving'}
                    </span>
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={adminFloatingEnabled}
                onClick={() => {
                  if (adminFloatingEnabled) {
                    setAdminFloatingEnabled(false);
                  } else {
                    setAdminPinInput('');
                    setAdminPinError(null);
                    setAdminPinVerified(false);
                    setAdminPinShow(false);
                    setAdminPinModalOpen(true);
                  }
                }}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-100 truncate">
                      Admin Panel
                    </span>
                    <span className="block text-[11px] text-slate-400 truncate">
                      {adminFloatingEnabled
                        ? 'ON · Floating admin icons screen par dikhenge'
                        : 'OFF · ON karne ke liye PIN enter karein'}
                    </span>
                  </span>
                </span>
                <span
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold shrink-0 ${
                    adminFloatingEnabled
                      ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                      : 'bg-slate-700/40 border-white/15 text-slate-300'
                  }`}
                >
                  {adminFloatingEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => go({ view: 'settings' })}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl hover:bg-white/[0.05] border border-transparent hover:border-white/10 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-400/35 text-sky-300 flex items-center justify-center shrink-0">
                    <Settings className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-slate-100 truncate">
                    Settings
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => go({ view: 'share-app' })}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl hover:bg-white/[0.05] border border-transparent hover:border-white/10 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-teal-500/15 border border-teal-400/35 text-teal-300 flex items-center justify-center shrink-0">
                    <Share2 className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-slate-100 truncate">
                    Share
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => go({ view: 'rate-us' })}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl hover:bg-white/[0.05] border border-transparent hover:border-white/10 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
                    <Star className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-slate-100 truncate">
                    Rate us
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => go({ view: 'feedback' })}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl hover:bg-white/[0.05] border border-transparent hover:border-white/10 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center shrink-0">
                    <MessageSquareHeart className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-slate-100 truncate">
                    Give us Feedback
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => go({ view: 'our-apps' })}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl hover:bg-white/[0.05] border border-transparent hover:border-white/10 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-blue-500/15 border border-blue-400/35 text-blue-300 flex items-center justify-center shrink-0">
                    <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-slate-100 truncate">
                    Our Apps
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              </button>
            </section>

            {/* Others Section */}
            <section aria-label="Others" className="space-y-1 pt-3 pb-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => go({ view: 'others' })}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl hover:bg-white/[0.05] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
              >
                <span className="text-xs font-bold tracking-wide text-amber-300/95 uppercase">
                  Others
                </span>
                <ChevronRight className="w-4 h-4 text-amber-300/80 shrink-0" aria-hidden="true" />
              </button>

              {(
                [
                  { label: 'About Us', view: 'about-us' },
                  { label: 'Contact Us', view: 'contact-us' },
                  { label: 'Privacy Policy', view: 'privacy-policy' },
                  { label: 'Terms & Conditions', view: 'terms-conditions' },
                  { label: 'Refunds Policy', view: 'refunds-policy' },
                ] as const
              ).map((item) => (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => go({ view: item.view })}
                  className="w-full min-h-[44px] px-3 py-2.5 rounded-xl hover:bg-white/[0.05] text-left text-sm font-medium text-slate-300 hover:text-white flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <span>{item.label}</span>
                  <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
                </button>
              ))}
            </section>
          </div>
        </aside>

        {adminPinModalOpen &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Admin Panel PIN Verification"
              onClick={() => {
                setAdminPinModalOpen(false);
                setAdminPinInput('');
                setAdminPinError(null);
                setAdminPinVerified(false);
                setAdminPinShow(false);
              }}
              className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/65"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm rounded-2xl bg-gradient-to-b from-[#172448] to-[#0E1730] border-2 border-amber-400/70 shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-5 space-y-4 text-slate-100"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/45 text-amber-300 flex items-center justify-center shrink-0">
                      {adminPinVerified ? (
                        <ShieldCheck className="w-5 h-5 text-emerald-300" aria-hidden="true" />
                      ) : (
                        <Lock className="w-5 h-5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-white leading-tight">
                        {adminPinVerified ? 'PIN Verified' : 'Admin Panel Lock'}
                      </h3>
                      <p className="text-xs text-slate-300 mt-0.5">
                        {adminPinVerified
                          ? 'Ab aap Admin Panel enable kar sakte hain'
                          : 'Enter 20 digit PIN'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close PIN Dialog"
                    onClick={() => {
                      setAdminPinModalOpen(false);
                      setAdminPinInput('');
                      setAdminPinError(null);
                      setAdminPinVerified(false);
                      setAdminPinShow(false);
                    }}
                    className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {!adminPinVerified ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!adminPinInput.trim()) {
                        setAdminPinError('Kripya PIN enter karein.');
                        return;
                      }
                      if (verifyAdminPanelPin(adminPinInput)) {
                        setAdminPinError(null);
                        setAdminPinVerified(true);
                      } else {
                        setAdminPinError('Galat PIN! Kripya sahi PIN enter karein.');
                      }
                    }}
                    className="space-y-3.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <label
                          htmlFor="admin-panel-pin-input"
                          className="text-amber-200"
                        >
                          Enter 20 digit PIN
                        </label>
                        <span className="font-mono-tabular text-slate-400">
                          {adminPinInput.length} / {ADMIN_PANEL_PIN_MAX_LENGTH}
                        </span>
                      </div>

                      <div className="relative">
                        <input
                          ref={adminPinInputRef}
                          id="admin-panel-pin-input"
                          type={adminPinShow ? 'text' : 'password'}
                          inputMode="numeric"
                          autoComplete="off"
                          maxLength={ADMIN_PANEL_PIN_MAX_LENGTH}
                          value={adminPinInput}
                          onChange={(e) => {
                            const digitsOnly = e.target.value
                              .replace(/\D/g, '')
                              .slice(0, ADMIN_PANEL_PIN_MAX_LENGTH);
                            setAdminPinInput(digitsOnly);
                            if (adminPinError) setAdminPinError(null);
                          }}
                          placeholder="Enter 20 digit PIN"
                          className={`w-full h-11 pl-3.5 pr-11 rounded-xl bg-[#070D1D] border text-sm font-mono-tabular tracking-[0.18em] text-white placeholder:tracking-normal placeholder:text-slate-500 focus:outline-none ${
                            adminPinError
                              ? 'border-rose-400 focus:border-rose-400'
                              : 'border-cyan-400/35 focus:border-amber-400'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setAdminPinShow((prev) => !prev)}
                          aria-label={adminPinShow ? 'Hide PIN' : 'Show PIN'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg hover:bg-white/10 text-slate-300 flex items-center justify-center cursor-pointer"
                        >
                          {adminPinShow ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      {adminPinError && (
                        <p className="text-xs font-semibold text-rose-300 pt-0.5">
                          {adminPinError}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAdminPinModalOpen(false);
                          setAdminPinInput('');
                          setAdminPinError(null);
                          setAdminPinVerified(false);
                          setAdminPinShow(false);
                        }}
                        className="flex-1 h-10 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 font-bold text-xs cursor-pointer transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex-1 h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        OK
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3.5">
                    <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/45 px-3.5 py-3 flex items-center gap-2.5 text-xs font-semibold text-emerald-200">
                      <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
                      <span>
                        PIN sahi verify ho gaya hai. Niche button daba kar Admin Panel ON karein.
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAdminPinModalOpen(false);
                          setAdminPinInput('');
                          setAdminPinError(null);
                          setAdminPinVerified(false);
                          setAdminPinShow(false);
                        }}
                        className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 font-bold text-xs cursor-pointer transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAdminFloatingEnabled(true);
                          setAdminPinModalOpen(false);
                          setAdminPinInput('');
                          setAdminPinError(null);
                          setAdminPinVerified(false);
                          setAdminPinShow(false);
                        }}
                        className="flex-1 h-10 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Check className="w-4 h-4 stroke-[2.6]" />
                        <span>Enable Admin Panel (ON)</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>,
            document.body
          )}
      </div>
    );
  }
);

QuickMenuDrawer.displayName = 'QuickMenuDrawer';
