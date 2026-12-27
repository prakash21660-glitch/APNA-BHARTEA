import {
  Award,
  Check,
  ClipboardPaste,
  Link2,
  Minus,
  Palette,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { MentorTrack } from '../types';
import {
  AttendanceChallengeConfigItem,
  AttendanceMasterConfig,
  AttendanceRosterEntry,
  ChallengeIconId,
  DEFAULT_CHALLENGE_ITEMS,
  DEFAULT_POINTS_RULE,
  resetLocalAttendanceTracker,
  saveAttendanceMasterConfig,
  TopBarThemeId,
  useAttendanceChallenges,
} from '../utils/attendanceChallengeStore';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

interface AttendanceAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ADMIN_BAR_KEY = 'admin-panel:attendance';

const ICON_OPTIONS: { id: ChallengeIconId; label: string }[] = [
  { id: 'calendar', label: 'Calendar' },
  { id: 'flame', label: 'Streak' },
  { id: 'help', label: 'Doubt' },
  { id: 'trophy', label: 'Mock' },
  { id: 'layers', label: 'Backlog' },
  { id: 'heart', label: 'Mindset' },
  { id: 'target', label: 'Target' },
];

const THEME_OPTIONS: { id: TopBarThemeId; label: string; swatch: string }[] = [
  { id: 'emerald', label: 'Emerald', swatch: '#10B981' },
  { id: 'amber', label: 'Amber', swatch: '#F59E0B' },
  { id: 'blue', label: 'Blue', swatch: '#3B82F6' },
  { id: 'violet', label: 'Violet', swatch: '#8B5CF6' },
  { id: 'rose', label: 'Rose', swatch: '#F43F5E' },
  { id: 'dark', label: 'Dark', swatch: '#334155' },
];

const ACCENT_PRESETS = [
  '#34D399',
  '#FBBF24',
  '#38BDF8',
  '#A78BFA',
  '#FB7185',
  '#2DD4BF',
  '#FB923C',
];

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export const AttendanceAdminModal: React.FC<AttendanceAdminModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { config, tracker, currentStreak } = useAttendanceChallenges();
  const [draft, setDraft] = useState<AttendanceMasterConfig>(config);
  const [activeTab, setActiveTab] = useState<'challenges' | 'points' | 'roster'>(
    'challenges'
  );
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(
    config.challenges[0]?.id || ''
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);

  // Quick Add Student state
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentTrack, setNewStudentTrack] = useState<MentorTrack>('11th');
  const [newStudentPoints, setNewStudentPoints] = useState(100);
  const [newStudentDays, setNewStudentDays] = useState(10);
  const [newStudentTarget, setNewStudentTarget] = useState(21);

  const { headerStyle: adminBarStyle } = useTopBarTheme(ADMIN_BAR_KEY);

  useEffect(() => {
    if (isOpen) {
      setDraft({
        challenges: config.challenges.map((c) => ({ ...c })),
        pointsRule: { ...config.pointsRule },
        roster: config.roster.map((r) => ({ ...r })),
      });
      setSelectedChallengeId((prev) =>
        config.challenges.some((c) => c.id === prev)
          ? prev
          : config.challenges[0]?.id || ''
      );
      setSavedNotice(false);
      setResetNotice(false);
    }
  }, [isOpen, config]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectedChallenge =
    draft.challenges.find((c) => c.id === selectedChallengeId) ||
    draft.challenges[0] ||
    null;

  const updateChallenge = <K extends keyof AttendanceChallengeConfigItem>(
    id: string,
    key: K,
    value: AttendanceChallengeConfigItem[K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      challenges: prev.challenges.map((c) =>
        c.id === id ? { ...c, [key]: value } : c
      ),
    }));
    setSavedNotice(false);
  };

  const handleAddChallenge = () => {
    const newId = `challenge-${Date.now()}`;
    const item: AttendanceChallengeConfigItem = {
      id: newId,
      title: 'New Daily Challenge',
      description:
        'Roz apna progress submit karein aur discipline points kamayein.',
      formPurpose: 'Google Form · Daily Check-In',
      targetDays: 21,
      pointsPerSubmit: draft.pointsRule.defaultPointsPerSubmit || 10,
      iconId: 'target',
      formUrl: '',
      topBarTheme: 'emerald',
      accentColor: '#34D399',
      cardBgColor: '',
      formFrameTheme: 'dark',
      noticeText:
        'Form submit karne ke baad daily point ke liye "Mark Complete" dabayein.',
      enabled: true,
      showTopBarIcon: true,
      showExternalBtn: true,
      isDefault: false,
    };
    setDraft((prev) => ({
      ...prev,
      challenges: [...prev.challenges, item],
    }));
    setSelectedChallengeId(newId);
    setSavedNotice(false);
  };

  const handleDeleteChallenge = (id: string) => {
    if (draft.challenges.length <= 1) return;
    setDraft((prev) => {
      const remaining = prev.challenges.filter((c) => c.id !== id);
      if (selectedChallengeId === id) {
        setSelectedChallengeId(remaining[0]?.id || '');
      }
      return { ...prev, challenges: remaining };
    });
    setSavedNotice(false);
  };

  const handlePasteLink = async (id: string) => {
    try {
      const txt = await navigator.clipboard.readText();
      if (txt?.trim()) {
        updateChallenge(id, 'formUrl', txt.trim());
      }
    } catch {
      // Clipboard unavailable; manual paste works
    }
  };

  const handleAddRosterStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStudentName.trim();
    if (!trimmed) return;
    const entry: AttendanceRosterEntry = {
      id: `stu-${Date.now()}`,
      name: trimmed.slice(0, 50),
      track: newStudentTrack,
      points: clampInt(newStudentPoints, 0, 1000000),
      daysCompleted: clampInt(newStudentDays, 0, 365),
      targetDays: clampInt(newStudentTarget, 1, 365),
    };
    setDraft((prev) => ({
      ...prev,
      roster: [...prev.roster, entry],
    }));
    setNewStudentName('');
    setSavedNotice(false);
  };

  const updateRosterEntry = <K extends keyof AttendanceRosterEntry>(
    id: string,
    key: K,
    value: AttendanceRosterEntry[K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      roster: prev.roster.map((r) =>
        r.id === id ? { ...r, [key]: value } : r
      ),
    }));
    setSavedNotice(false);
  };

  const handleDeleteRosterEntry = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      roster: prev.roster.filter((r) => r.id !== id),
    }));
    setSavedNotice(false);
  };

  const handleSave = () => {
    saveAttendanceMasterConfig(draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleResetDefaults = () => {
    setDraft({
      challenges: DEFAULT_CHALLENGE_ITEMS.map((c) => ({ ...c })),
      pointsRule: { ...DEFAULT_POINTS_RULE },
      roster: draft.roster,
    });
    setSelectedChallengeId(DEFAULT_CHALLENGE_ITEMS[0].id);
    setSavedNotice(false);
  };

  const handleResetTracker = () => {
    resetLocalAttendanceTracker();
    setResetNotice(true);
    window.setTimeout(() => setResetNotice(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Attendance Admin Panel"
      className="fixed inset-0 z-[120] w-screen h-[100dvh] bg-black flex flex-col overflow-hidden text-slate-100"
    >
      {/* Dedicated Per-Admin-Panel Top Navigation Bar */}
      <header
        style={adminBarStyle}
        className="relative w-full pt-[env(safe-area-inset-top,0px)] border-b border-white/15 bg-black shadow-[0_6px_22px_rgba(0,0,0,0.65)] shrink-0"
      >
        <div className="app-bar-safe-x w-full h-14 sm:h-16 px-3 sm:px-5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/50 text-amber-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold tracking-wide text-white truncate leading-tight">
                Attendance · Admin Panel
              </h2>
              <p className="text-[10.5px] sm:text-[11px] text-slate-300/80 truncate leading-tight mt-0.5">
                Challenges, Google Forms, Design, Points &amp; Student Board
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <TopBarColorButton
              barKey={ADMIN_BAR_KEY}
              barLabel="Attendance Admin Top Bar"
              previewTitle="Attendance · Admin Panel"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Attendance Admin Panel and Go Back"
              title="Band karein aur back jayein"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-100 flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform"
            >
              <X className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* 3-Tab Switcher */}
      <div
        role="tablist"
        aria-label="Attendance Admin Sections"
        className="px-3 sm:px-5 py-2 border-b border-white/10 bg-black shrink-0"
      >
        <div className="max-w-4xl mx-auto flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'challenges'}
            onClick={() => setActiveTab('challenges')}
            className={`h-9 px-3.5 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === 'challenges'
                ? 'bg-amber-400/20 border-amber-400/70 text-amber-100'
                : 'bg-[rgba(66,66,66,0.6)] border-white/10 text-slate-300'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Challenges &amp; Forms ({draft.challenges.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'points'}
            onClick={() => setActiveTab('points')}
            className={`h-9 px-3.5 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === 'points'
                ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-100'
                : 'bg-[rgba(66,66,66,0.6)] border-white/10 text-slate-300'
            }`}
          >
            <Award className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Points &amp; Categories</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'roster'}
            onClick={() => setActiveTab('roster')}
            className={`h-9 px-3.5 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === 'roster'
                ? 'bg-sky-500/20 border-sky-400/70 text-sky-100'
                : 'bg-[rgba(66,66,66,0.6)] border-white/10 text-slate-300'
            }`}
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Student Board ({draft.roster.length})</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-4 sm:py-5">
        <div className="max-w-4xl mx-auto space-y-4 pb-6">
          {/* TAB 1: CHALLENGES & GOOGLE FORMS */}
          {activeTab === 'challenges' && (
            <>
              {/* Challenge Selector Strip */}
              <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-sm font-extrabold text-white">
                    Challenge Select Karein ya Naya Banayein
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddChallenge}
                    className="h-9 px-3 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/60 text-emerald-100 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Add Challenge</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {draft.challenges.map((c) => {
                    const active = selectedChallenge?.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedChallengeId(c.id)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors max-w-full truncate ${
                          active
                            ? 'bg-amber-400/25 border-amber-400/75 text-amber-100'
                            : 'bg-black/60 border-white/15 text-slate-300'
                        } ${!c.enabled ? 'opacity-55 line-through' : ''}`}
                      >
                        {c.title}
                      </button>
                    );
                  })}
                </div>
              </section>

              {selectedChallenge && (
                <>
                  {/* Basic Info + Google Form Link */}
                  <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h3 className="text-sm font-extrabold text-white">
                        Challenge Details &amp; Google Form Link
                      </h3>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateChallenge(
                              selectedChallenge.id,
                              'enabled',
                              !selectedChallenge.enabled
                            )
                          }
                          className={`h-8 px-3 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
                            selectedChallenge.enabled
                              ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-100'
                              : 'bg-black/60 border-white/20 text-slate-300'
                          }`}
                        >
                          {selectedChallenge.enabled ? 'Public: ON' : 'Hidden: OFF'}
                        </button>
                        {draft.challenges.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteChallenge(selectedChallenge.id)
                            }
                            aria-label="Delete challenge"
                            className="h-8 px-2.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-200">
                          Challenge Title
                        </span>
                        <input
                          type="text"
                          value={selectedChallenge.title}
                          onChange={(e) =>
                            updateChallenge(
                              selectedChallenge.id,
                              'title',
                              e.target.value
                            )
                          }
                          className="w-full h-10 px-3 rounded-xl bg-black/60 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400/70"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-200">
                          Short Subtitle / Purpose
                        </span>
                        <input
                          type="text"
                          value={selectedChallenge.formPurpose}
                          onChange={(e) =>
                            updateChallenge(
                              selectedChallenge.id,
                              'formPurpose',
                              e.target.value
                            )
                          }
                          className="w-full h-10 px-3 rounded-xl bg-black/60 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400/70"
                        />
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-200">
                        Description (Student ko kya karna hai aur kya hoga)
                      </span>
                      <textarea
                        rows={3}
                        value={selectedChallenge.description}
                        onChange={(e) =>
                          updateChallenge(
                            selectedChallenge.id,
                            'description',
                            e.target.value
                          )
                        }
                        className="w-full p-3 rounded-xl bg-black/60 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400/70"
                      />
                    </label>

                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-slate-200">
                        Google Form Link (Kisi bhi account se copy-paste karein)
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={selectedChallenge.formUrl}
                          onChange={(e) =>
                            updateChallenge(
                              selectedChallenge.id,
                              'formUrl',
                              e.target.value
                            )
                          }
                          placeholder="https://docs.google.com/forms/d/e/..."
                          className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-black/60 border border-white/15 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
                        />
                        <button
                          type="button"
                          onClick={() => handlePasteLink(selectedChallenge.id)}
                          className="h-10 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-amber-300 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Paste</span>
                        </button>
                      </div>
                      <p className="text-[10.5px] text-slate-300/80">
                        Always-on 150px bottom native ad sabhi Google Forms ke
                        neeche fixed rahega (Focus Mode ON hone par bhi).
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div className="bg-black/60 border border-white/10 rounded-xl p-3 space-y-1.5">
                        <div className="text-xs font-bold text-slate-200">
                          Target Days
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateChallenge(
                                selectedChallenge.id,
                                'targetDays',
                                clampInt(selectedChallenge.targetDays - 1, 1, 365)
                              )
                            }
                            className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <span className="text-base font-black text-white tabular-nums">
                            {selectedChallenge.targetDays}d
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateChallenge(
                                selectedChallenge.id,
                                'targetDays',
                                clampInt(selectedChallenge.targetDays + 1, 1, 365)
                              )
                            }
                            className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="bg-black/60 border border-white/10 rounded-xl p-3 space-y-1.5">
                        <div className="text-xs font-bold text-slate-200">
                          Points Per Submit
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateChallenge(
                                selectedChallenge.id,
                                'pointsPerSubmit',
                                clampInt(
                                  selectedChallenge.pointsPerSubmit - 5,
                                  0,
                                  1000
                                )
                              )
                            }
                            className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <span className="text-base font-black text-amber-300 tabular-nums">
                            +{selectedChallenge.pointsPerSubmit}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateChallenge(
                                selectedChallenge.id,
                                'pointsPerSubmit',
                                clampInt(
                                  selectedChallenge.pointsPerSubmit + 5,
                                  0,
                                  1000
                                )
                              )
                            }
                            className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-200">
                        Form Top Notice / Instruction (Optional)
                      </span>
                      <input
                        type="text"
                        value={selectedChallenge.noticeText}
                        onChange={(e) =>
                          updateChallenge(
                            selectedChallenge.id,
                            'noticeText',
                            e.target.value
                          )
                        }
                        className="w-full h-10 px-3 rounded-xl bg-black/60 border border-white/15 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400/70"
                      />
                    </label>
                  </section>

                  {/* Visual Design & Google Form Wrapper Customization */}
                  <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-4">
                    <div className="flex items-center gap-2">
                      <Palette
                        className="w-4.5 h-4.5 text-amber-300"
                        aria-hidden="true"
                      />
                      <h3 className="text-sm font-extrabold text-white">
                        Google Form Color &amp; Design Customization
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold text-slate-200">
                          Top Bar Theme
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {THEME_OPTIONS.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() =>
                                updateChallenge(
                                  selectedChallenge.id,
                                  'topBarTheme',
                                  t.id
                                )
                              }
                              className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                                selectedChallenge.topBarTheme === t.id
                                  ? 'bg-white/20 border-white/60 text-white'
                                  : 'bg-black/60 border-white/15 text-slate-300'
                              }`}
                            >
                              <span
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: t.swatch }}
                              />
                              <span>{t.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold text-slate-200">
                          Progress Bar &amp; Accent Color
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {ACCENT_PRESETS.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() =>
                                updateChallenge(
                                  selectedChallenge.id,
                                  'accentColor',
                                  hex
                                )
                              }
                              aria-label={`Set accent ${hex}`}
                              className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                                selectedChallenge.accentColor.toLowerCase() ===
                                hex.toLowerCase()
                                  ? 'border-white scale-110'
                                  : 'border-white/20'
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                          <input
                            type="color"
                            value={selectedChallenge.accentColor || '#34D399'}
                            onChange={(e) =>
                              updateChallenge(
                                selectedChallenge.id,
                                'accentColor',
                                e.target.value
                              )
                            }
                            aria-label="Pick custom accent color"
                            className="w-8 h-7 rounded bg-black/60 border border-white/20 cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold text-slate-200">
                          Challenge Icon
                        </span>
                        <select
                          value={selectedChallenge.iconId}
                          onChange={(e) =>
                            updateChallenge(
                              selectedChallenge.id,
                              'iconId',
                              e.target.value as ChallengeIconId
                            )
                          }
                          className="w-full h-10 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white focus:outline-none"
                        >
                          {ICON_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold text-slate-200">
                          Form Frame Style
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(['dark', 'light'] as const).map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() =>
                                updateChallenge(
                                  selectedChallenge.id,
                                  'formFrameTheme',
                                  mode
                                )
                              }
                              className={`h-10 rounded-xl border text-xs font-bold capitalize cursor-pointer ${
                                selectedChallenge.formFrameTheme === mode
                                  ? 'bg-amber-400/25 border-amber-400/70 text-amber-100'
                                  : 'bg-black/60 border-white/15 text-slate-300'
                              }`}
                            >
                              {mode}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold text-slate-200">
                          Custom Card Tint (Optional)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={selectedChallenge.cardBgColor}
                            onChange={(e) =>
                              updateChallenge(
                                selectedChallenge.id,
                                'cardBgColor',
                                e.target.value
                              )
                            }
                            placeholder="#0D1426"
                            className="flex-1 min-w-0 h-10 px-2.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white focus:outline-none"
                          />
                          {selectedChallenge.cardBgColor && (
                            <button
                              type="button"
                              onClick={() =>
                                updateChallenge(
                                  selectedChallenge.id,
                                  'cardBgColor',
                                  ''
                                )
                              }
                              className="h-10 px-2 rounded-xl bg-white/10 text-[10px] font-bold cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedChallenge.showTopBarIcon}
                          onChange={(e) =>
                            updateChallenge(
                              selectedChallenge.id,
                              'showTopBarIcon',
                              e.target.checked
                            )
                          }
                          className="accent-amber-400 w-4 h-4"
                        />
                        <span>Show Icon in Form Top Bar</span>
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedChallenge.showExternalBtn}
                          onChange={(e) =>
                            updateChallenge(
                              selectedChallenge.id,
                              'showExternalBtn',
                              e.target.checked
                            )
                          }
                          className="accent-amber-400 w-4 h-4"
                        />
                        <span>Show External Browser Button</span>
                      </label>
                    </div>
                  </section>
                </>
              )}
            </>
          )}

          {/* TAB 2: POINTS & CATEGORY RULES */}
          {activeTab === 'points' && (
            <>
              <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <Trophy
                    className="w-4.5 h-4.5 text-amber-300"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-extrabold text-white">
                    Point System &amp; Category Thresholds
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block bg-black/60 border border-white/10 rounded-xl p-3 space-y-1.5">
                    <span className="text-xs font-bold text-slate-200">
                      Default Points Per Form Submit
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={draft.pointsRule.defaultPointsPerSubmit}
                      onChange={(e) => {
                        setDraft((prev) => ({
                          ...prev,
                          pointsRule: {
                            ...prev.pointsRule,
                            defaultPointsPerSubmit: clampInt(
                              Number(e.target.value),
                              0,
                              1000
                            ),
                          },
                        }));
                        setSavedNotice(false);
                      }}
                      className="w-full h-10 px-3 rounded-lg bg-black/70 border border-white/15 text-base font-black text-amber-300 focus:outline-none tabular-nums"
                    />
                  </label>

                  <label className="block bg-black/60 border border-white/10 rounded-xl p-3 space-y-1.5">
                    <span className="text-xs font-bold text-slate-200">
                      7-Day Streak Bonus Points
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={draft.pointsRule.streakBonusPer7Days}
                      onChange={(e) => {
                        setDraft((prev) => ({
                          ...prev,
                          pointsRule: {
                            ...prev.pointsRule,
                            streakBonusPer7Days: clampInt(
                              Number(e.target.value),
                              0,
                              1000
                            ),
                          },
                        }));
                        setSavedNotice(false);
                      }}
                      className="w-full h-10 px-3 rounded-lg bg-black/70 border border-white/15 text-base font-black text-emerald-300 focus:outline-none tabular-nums"
                    />
                  </label>

                  <label className="block bg-black/60 border border-white/10 rounded-xl p-3 space-y-1.5">
                    <span className="text-xs font-bold text-emerald-200">
                      Aage (Leading) Category ≥ %
                    </span>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={draft.pointsRule.leadingMinPercent}
                      onChange={(e) => {
                        setDraft((prev) => ({
                          ...prev,
                          pointsRule: {
                            ...prev.pointsRule,
                            leadingMinPercent: clampInt(
                              Number(e.target.value),
                              10,
                              100
                            ),
                          },
                        }));
                        setSavedNotice(false);
                      }}
                      className="w-full h-10 px-3 rounded-lg bg-black/70 border border-white/15 text-base font-black text-emerald-300 focus:outline-none tabular-nums"
                    />
                  </label>

                  <label className="block bg-black/60 border border-white/10 rounded-xl p-3 space-y-1.5">
                    <span className="text-xs font-bold text-amber-200">
                      Active (On Track) Category ≥ %
                    </span>
                    <input
                      type="number"
                      min={5}
                      max={95}
                      value={draft.pointsRule.onTrackMinPercent}
                      onChange={(e) => {
                        setDraft((prev) => ({
                          ...prev,
                          pointsRule: {
                            ...prev.pointsRule,
                            onTrackMinPercent: clampInt(
                              Number(e.target.value),
                              5,
                              95
                            ),
                          },
                        }));
                        setSavedNotice(false);
                      }}
                      className="w-full h-10 px-3 rounded-lg bg-black/70 border border-white/15 text-base font-black text-amber-300 focus:outline-none tabular-nums"
                    />
                  </label>
                </div>
              </section>

              <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Is Mobile Ka Local Tracker
                  </h3>
                  <p className="text-xs text-slate-300/85 mt-0.5">
                    Points: {tracker.totalPoints} · Streak: {currentStreak}d ·
                    Days Logged: {tracker.allCheckInDates.length}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetTracker}
                  className="h-9 px-3.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{resetNotice ? 'Cleared!' : 'Reset My Tracker'}</span>
                </button>
              </section>
            </>
          )}

          {/* TAB 3: STUDENT PROGRESS ROSTER / BOARD */}
          {activeTab === 'roster' && (
            <>
              <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Student Progress Board Mein Entry Jodein
                  </h3>
                  <p className="text-[11.5px] text-slate-300/80 mt-0.5">
                    Is device par aapke apne points automatic update hote hain.
                    Google Sheet se class students ke points yahan add/update
                    kar sakte hain.
                  </p>
                </div>

                <form
                  onSubmit={handleAddRosterStudent}
                  className="grid grid-cols-2 sm:grid-cols-6 gap-2.5"
                >
                  <input
                    type="text"
                    required
                    value={newStudentName}
                    onChange={(e) => setNewStudentName(e.target.value)}
                    placeholder="Student Name"
                    className="col-span-2 sm:col-span-2 h-10 px-3 rounded-xl bg-black/60 border border-white/15 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  <select
                    value={newStudentTrack}
                    onChange={(e) =>
                      setNewStudentTrack(e.target.value as MentorTrack)
                    }
                    className="h-10 px-2.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white focus:outline-none"
                  >
                    <option value="11th">11th</option>
                    <option value="12th">12th</option>
                    <option value="DROPPER">DROPPER</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    value={newStudentPoints}
                    onChange={(e) =>
                      setNewStudentPoints(Number(e.target.value))
                    }
                    placeholder="Points"
                    className="h-10 px-2.5 rounded-xl bg-black/60 border border-white/15 text-xs text-amber-300 font-bold focus:outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    max={365}
                    value={newStudentDays}
                    onChange={(e) => setNewStudentDays(Number(e.target.value))}
                    placeholder="Days"
                    className="h-10 px-2.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-10 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </form>
                <div className="flex items-center gap-2 text-[11px] text-slate-300">
                  <span>Target Days for new entry:</span>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={newStudentTarget}
                    onChange={(e) =>
                      setNewStudentTarget(clampInt(Number(e.target.value), 1, 365))
                    }
                    className="w-16 h-7 px-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white"
                  />
                </div>
              </section>

              <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-2.5">
                <h3 className="text-sm font-extrabold text-white">
                  Added Students ({draft.roster.length})
                </h3>
                {draft.roster.length === 0 ? (
                  <p className="text-xs text-slate-300/80 py-3">
                    Abhi koi extra student entry nahi hai — board par sirf is
                    mobile ke live points dikhenge.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {draft.roster.map((r) => (
                      <div
                        key={r.id}
                        className="bg-black/60 border border-white/10 rounded-xl p-2.5 flex items-center gap-2 flex-wrap"
                      >
                        <input
                          type="text"
                          value={r.name}
                          onChange={(e) =>
                            updateRosterEntry(r.id, 'name', e.target.value)
                          }
                          className="flex-1 min-w-[120px] h-8 px-2.5 rounded-lg bg-black/70 border border-white/15 text-xs font-bold text-white"
                        />
                        <input
                          type="number"
                          min={0}
                          value={r.points}
                          onChange={(e) =>
                            updateRosterEntry(
                              r.id,
                              'points',
                              clampInt(Number(e.target.value), 0, 1000000)
                            )
                          }
                          className="w-20 h-8 px-2 rounded-lg bg-black/70 border border-white/15 text-xs font-black text-amber-300 tabular-nums"
                          title="Points"
                        />
                        <input
                          type="number"
                          min={0}
                          max={365}
                          value={r.daysCompleted}
                          onChange={(e) =>
                            updateRosterEntry(
                              r.id,
                              'daysCompleted',
                              clampInt(Number(e.target.value), 0, 365)
                            )
                          }
                          className="w-16 h-8 px-2 rounded-lg bg-black/70 border border-white/15 text-xs text-white tabular-nums"
                          title="Days Completed"
                        />
                        <span className="text-[11px] text-slate-400">
                          / {r.targetDays}d
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteRosterEntry(r.id)}
                          aria-label={`Delete ${r.name}`}
                          className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-200 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>

      {/* Pinned Footer */}
      <footer className="w-full shrink-0 bg-black border-t border-white/15 px-3 sm:px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="h-11 px-4 rounded-xl bg-[rgba(66,66,66,0.6)] hover:bg-[rgba(86,86,86,0.7)] border border-white/15 text-slate-200 text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer active:scale-95 transition-transform"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Default</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className={`h-11 px-6 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer active:scale-95 transition-all shadow-lg ${
              savedNotice
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
            }`}
          >
            <Check className="w-4.5 h-4.5 stroke-[2.5]" aria-hidden="true" />
            <span>{savedNotice ? 'Saved!' : 'Save & Publish'}</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
