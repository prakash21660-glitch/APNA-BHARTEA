import {
  ArrowLeft,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  FolderOpen,
  Link2,
  RefreshCw,
  RotateCcw,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getSubjectMetaById } from '../data/subjectMeta';
import {
  compressTeacherAvatarFile,
  getSubjectTeacherProfile,
  makeSubjectTeacherDriveSlotId,
  resetSubjectTeacherAvatar,
  updateSubjectTeacherAvatar,
  updateSubjectTeacherDriveUrl,
} from '../data/subjectTeacherProfiles';
import { SubjectId } from '../types';
import { parseCloudDriveLink } from '../utils/cloudMediaSystem';
import { useCloudMedia } from './CloudMediaVault';
import { ActiveFileStatePayload, InAppDriveExplorer } from './InAppDriveExplorer';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

interface SubjectTeacherDriveModalProps {
  isOpen: boolean;
  subjectId: SubjectId;
  onClose: () => void;
  onProfileChanged?: () => void;
}

export const SubjectTeacherDriveModal: React.FC<SubjectTeacherDriveModalProps> =
  memo(({ isOpen, subjectId, onClose, onProfileChanged }) => {
    const { setSlotBinding, removeSlotBinding } = useCloudMedia();
    const subjectMeta = useMemo(
      () => getSubjectMetaById(subjectId),
      [subjectId]
    );
    const slotId = useMemo(
      () => makeSubjectTeacherDriveSlotId(subjectId),
      [subjectId]
    );
    const { headerStyle: teacherHeaderStyle } = useTopBarTheme('teacher:drive');

    const [profile, setProfile] = useState(() =>
      getSubjectTeacherProfile(subjectId)
    );
    const [adminPanelOpen, setAdminPanelOpen] = useState(
      () => !getSubjectTeacherProfile(subjectId).driveUrl
    );
    const [driveInput, setDriveInput] = useState(
      () => getSubjectTeacherProfile(subjectId).driveUrl || ''
    );
    const [driveError, setDriveError] = useState<string | null>(null);
    const [photoError, setPhotoError] = useState<string | null>(null);
    const [savedToast, setSavedToast] = useState<string | null>(null);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);
    const [isNestedInDrive, setIsNestedInDrive] = useState(false);
    const [navigateBackSignal, setNavigateBackSignal] = useState(0);
    const [activeFileState, setActiveFileState] =
      useState<ActiveFileStatePayload | null>(null);

    // Auto-hiding top bar state for Drive view (scroll down hides, scroll up or tap shows)
    const [topBarVisible, setTopBarVisible] = useState(true);
    const lastScrollYRef = useRef(0);

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const toastTimerRef = useRef<number | null>(null);

    const refreshLocalProfile = useCallback(() => {
      const next = getSubjectTeacherProfile(subjectId);
      setProfile(next);
      setDriveInput(next.driveUrl || '');
      return next;
    }, [subjectId]);

    useEffect(() => {
      if (!isOpen) return;
      const loaded = refreshLocalProfile();
      setDriveError(null);
      setPhotoError(null);
      setIsNestedInDrive(false);
      setNavigateBackSignal(0);
      setActiveFileState(null);
      setTopBarVisible(true);
      setAdminPanelOpen(!loaded.driveUrl);
    }, [isOpen, refreshLocalProfile]);

    useEffect(() => {
      return () => {
        if (toastTimerRef.current !== null) {
          window.clearTimeout(toastTimerRef.current);
        }
      };
    }, []);

    const handleHeaderBack = useCallback(() => {
      if (activeFileState?.activeFile) {
        activeFileState.onBackToList();
        return;
      }
      if (isNestedInDrive) {
        setNavigateBackSignal((n) => n + 1);
      } else {
        onClose();
      }
    }, [activeFileState, isNestedInDrive, onClose]);

    useEffect(() => {
      if (!isOpen) return;
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          handleHeaderBack();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, handleHeaderBack]);

    const showToast = useCallback((message: string) => {
      setSavedToast(message);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setSavedToast(null);
      }, 2400);
    }, []);

    const handlePhotoUpload = useCallback(
      async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setPhotoError(null);
        setUploadingPhoto(true);
        try {
          const compressed = await compressTeacherAvatarFile(file);
          updateSubjectTeacherAvatar(subjectId, compressed);
          refreshLocalProfile();
          onProfileChanged?.();
          showToast('Profile photo updated');
        } catch (err) {
          setPhotoError(
            err instanceof Error
              ? err.message
              : 'Photo upload karne me samasya aayi.'
          );
        } finally {
          setUploadingPhoto(false);
        }
      },
      [onProfileChanged, refreshLocalProfile, showToast, subjectId]
    );

    const handleResetAvatar = useCallback(() => {
      resetSubjectTeacherAvatar(subjectId);
      refreshLocalProfile();
      onProfileChanged?.();
      showToast('Default faculty photo restored');
    }, [onProfileChanged, refreshLocalProfile, showToast, subjectId]);

    const handlePasteClipboard = useCallback(async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setDriveInput(text.trim());
          setDriveError(null);
        }
      } catch {
        setDriveError(
          'Clipboard access blocked — link ko box me hold karke paste karein.'
        );
      }
    }, []);

    const handleSaveDriveLink = useCallback(
      (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = driveInput.trim();
        if (!trimmed) {
          setDriveError(
            'Pehle Google Drive folder ya file link paste karein.'
          );
          return;
        }
        const parsed = parseCloudDriveLink(trimmed);
        if (parsed.type === 'invalid') {
          setDriveError(
            'Valid Google Drive folder link paste karein (e.g. https://drive.google.com/drive/folders/...)'
          );
          return;
        }
        setDriveError(null);
        updateSubjectTeacherDriveUrl(subjectId, trimmed);
        setSlotBinding(
          slotId,
          trimmed,
          `${profile.teacherName} · ${subjectMeta.name}`
        );
        refreshLocalProfile();
        onProfileChanged?.();
        setAdminPanelOpen(false);
        showToast('Drive folder connected');
      },
      [
        driveInput,
        onProfileChanged,
        profile.teacherName,
        refreshLocalProfile,
        setSlotBinding,
        showToast,
        slotId,
        subjectId,
        subjectMeta.name,
      ]
    );

    const handleClearDriveLink = useCallback(() => {
      updateSubjectTeacherDriveUrl(subjectId, undefined);
      removeSlotBinding(slotId);
      refreshLocalProfile();
      onProfileChanged?.();
      setDriveError(null);
      setIsNestedInDrive(false);
      setActiveFileState(null);
      setAdminPanelOpen(true);
      showToast('Drive link removed');
    }, [
      onProfileChanged,
      refreshLocalProfile,
      removeSlotBinding,
      showToast,
      slotId,
      subjectId,
    ]);

    const handleContainerScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
      const target = e.currentTarget;
      const currentScrollY = target.scrollTop;
      const delta = currentScrollY - lastScrollYRef.current;

      if (delta > 8 && currentScrollY > 35 && topBarVisible) {
        setTopBarVisible(false);
      } else if (delta < -8 && !topBarVisible) {
        setTopBarVisible(true);
      }
      lastScrollYRef.current = currentScrollY;
    }, [topBarVisible]);

    const handleContentClick = useCallback(() => {
      setTopBarVisible((prev) => !prev);
    }, []);

    if (!isOpen) return null;

    const savedDriveUrl = profile.driveUrl;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${profile.teacherName} ${subjectMeta.name} Drive Folder`}
        onScroll={handleContainerScroll}
        className="fixed inset-0 z-50 w-full h-[100dvh] bg-black text-slate-100 flex flex-col overflow-y-auto overflow-x-hidden"
      >
        {/* Top Bar with absolute positioning (does NOT reserve space when hidden) */}
        <header
          style={teacherHeaderStyle}
          className={`fixed top-0 left-0 w-full z-50 bg-black/95 backdrop-blur-md border-b border-white/15 shadow-[0_4px_18px_rgba(0,0,0,0.7)] transition-transform duration-300 ease-in-out ${
            topBarVisible ? 'translate-y-0' : '-translate-y-full pointer-events-none'
          }`}
        >
          <div className="w-full px-2.5 sm:px-4 h-14 flex items-center justify-between gap-2">
            {activeFileState?.activeFile ? (
              <>
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={activeFileState.onBackToList}
                    aria-label="Back to list"
                    className="min-h-[36px] px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>List</span>
                  </button>
                  <span className="text-xs sm:text-sm font-bold text-white truncate">
                    {activeFileState.activeFile.title}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {activeFileState.totalFiles > 1 && (
                    <div className="inline-flex items-center rounded-lg bg-white/5 border border-white/10 px-1 py-0.5">
                      <button
                        type="button"
                        disabled={!activeFileState.hasPrev}
                        onClick={activeFileState.onPrev}
                        aria-label="Previous item"
                        className="min-w-[30px] min-h-[30px] rounded-md flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="px-1.5 font-mono-tabular text-[11px] font-bold text-amber-300">
                        {activeFileState.activeFileIndex + 1}/{activeFileState.totalFiles}
                      </span>
                      <button
                        type="button"
                        disabled={!activeFileState.hasNext}
                        onClick={activeFileState.onNext}
                        aria-label="Next item"
                        className="min-w-[30px] min-h-[30px] rounded-md flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <TopBarColorButton
                    barKey="teacher:drive"
                    barLabel="Teacher Drive Top Bar"
                    previewTitle={profile.teacherName}
                  />
                  <button
                    type="button"
                    onClick={activeFileState.onReload}
                    aria-label="Reload file"
                    className="min-w-[36px] min-h-[36px] rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={handleHeaderBack}
                    aria-label={isNestedInDrive ? 'Back to parent folder' : 'Back to subject'}
                    className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <ArrowLeft className="w-5 h-5 stroke-[2.3]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Change teacher profile photo"
                    title="Change Profile Photo"
                    className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full ring-2 ring-amber-400/85 overflow-hidden shrink-0 bg-[#1B120C] cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    <img
                      src={profile.avatarUrl}
                      alt={profile.teacherName}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Camera className="w-3.5 h-3.5 text-amber-300" />
                    </span>
                  </button>

                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold text-amber-300 truncate leading-tight">
                      {profile.teacherName}
                    </h2>
                    <p className="text-[11px] text-slate-300 truncate leading-tight">
                      {subjectMeta.name}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <TopBarColorButton
                    barKey="teacher:drive"
                    barLabel="Teacher Drive Top Bar"
                    previewTitle={profile.teacherName}
                  />
                  <button
                    type="button"
                    onClick={() => setAdminPanelOpen((prev) => !prev)}
                    aria-expanded={adminPanelOpen}
                    className={`min-h-[36px] px-2.5 sm:px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      adminPanelOpen
                        ? 'bg-amber-400 border-amber-300 text-slate-950'
                        : 'bg-amber-400/15 hover:bg-amber-400/25 border-amber-400/45 text-amber-200'
                    }`}
                  >
                    <Settings2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{adminPanelOpen ? 'Done' : 'Admin'}</span>
                  </button>

                  {isNestedInDrive && (
                    <button
                      type="button"
                      onClick={onClose}
                      aria-label="Close Drive screen"
                      title="Close"
                      className="min-w-[36px] min-h-[36px] rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </header>

        {/* Hidden photo picker */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoUpload}
          className="hidden"
          aria-hidden="true"
        />

        {/* Toast Strip */}
        {savedToast && (
          <div
            role="status"
            aria-live="polite"
            className="shrink-0 w-full bg-emerald-500/15 border-b border-emerald-400/35 px-3 sm:px-4 py-2 text-xs font-bold text-emerald-200 flex items-center justify-between gap-2 mt-14"
          >
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>{savedToast}</span>
            </span>
            <button
              type="button"
              onClick={() => setSavedToast(null)}
              aria-label="Dismiss notification"
              className="text-emerald-200/80 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Full-Width Admin Drawer (Collapsible) */}
        {adminPanelOpen && (
          <section className="shrink-0 w-full bg-[#0B1120] border-b border-amber-400/35 px-3 sm:px-5 py-3.5 space-y-3.5 max-h-[56dvh] overflow-y-auto mt-14">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full ring-2 ring-amber-400 overflow-hidden bg-[#1A120C] shrink-0">
                  <img
                    src={profile.avatarUrl}
                    alt={profile.teacherName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {profile.teacherName}
                  </p>
                  <p className="text-xs text-amber-300/90 truncate">
                    {profile.teacherSubtitle}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  <span>
                    {uploadingPhoto ? 'Uploading...' : 'Photo Upload / Change'}
                  </span>
                </button>

                {profile.hasCustomAvatar && (
                  <button
                    type="button"
                    onClick={handleResetAvatar}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>Default Photo</span>
                  </button>
                )}
              </div>
            </div>

            {photoError && (
              <p className="text-xs font-semibold text-rose-300">
                {photoError}
              </p>
            )}

            <form onSubmit={handleSaveDriveLink} className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
                <Link2 className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Admin: Google Drive Folder / File Link Paste Karein ({subjectMeta.name})
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 w-full">
                <div className="relative flex-1 flex items-center">
                  <input
                    id={`subject-teacher-drive-input-${subjectId}`}
                    type="text"
                    value={driveInput}
                    onChange={(e) => {
                      setDriveInput(e.target.value);
                      if (driveError) setDriveError(null);
                    }}
                    placeholder="https://drive.google.com/drive/folders/..."
                    aria-label="Google Drive Folder Link"
                    className="w-full min-h-[42px] pl-3.5 pr-20 py-2 rounded-xl bg-[#060912] border border-white/15 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      void handlePasteClipboard();
                    }}
                    className="absolute right-1.5 min-h-[30px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    <span>Paste</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="submit"
                    className="flex-1 sm:flex-initial min-h-[42px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm cursor-pointer transition-colors"
                  >
                    Save &amp; Show Content
                  </button>

                  {savedDriveUrl && (
                    <button
                      type="button"
                      onClick={handleClearDriveLink}
                      aria-label="Clear connected Google Drive link"
                      className="min-h-[42px] px-3 py-2 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/15 hover:border-rose-400/40 text-slate-300 hover:text-rose-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Google Drive folder ki sharing{' '}
                <span className="text-slate-200 font-semibold">
                  &quot;Anyone with the link&quot;
                </span>{' '}
                rakhein. Folder ke andar ka poora content 100% width par isi app ke andar khulega.
              </p>

              {driveError && (
                <p className="text-xs font-semibold text-rose-300">
                  {driveError}
                </p>
              )}
            </form>
          </section>
        )}

        {/* Content Area — starts at top without reserving space for top bar; tapping content toggles top bar */}
        <main
          onClick={handleContentClick}
          className="w-full flex-1 min-h-[100dvh] flex flex-col pt-14"
        >
          {!savedDriveUrl ? (
            <div className="w-full flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center">
                <FolderOpen className="w-6 h-6" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                {profile.teacherName} · Google Drive Folder Connect Karein
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 max-w-md leading-relaxed">
                Upar Admin box me Google Drive folder ka link paste karke{' '}
                <span className="text-amber-300 font-semibold">
                  Save &amp; Show Content
                </span>{' '}
                dabayein. Saare chapters, PDFs aur videos 100% full screen par yahin app ke andar khulenge.
              </p>
            </div>
          ) : (
            <div onClick={(e) => e.stopPropagation()} className="w-full flex-1 flex flex-col">
              <InAppDriveExplorer
                driveUrl={savedDriveUrl}
                slotId={slotId}
                ownerTitle={`${profile.teacherName} · ${subjectMeta.name}`}
                onOpenAdminSetup={() => setAdminPanelOpen(true)}
                onNestedStateChange={setIsNestedInDrive}
                navigateBackSignal={navigateBackSignal}
                onActiveFileStateChange={setActiveFileState}
              />
            </div>
          )}
        </main>
      </div>
    );
  });

SubjectTeacherDriveModal.displayName = 'SubjectTeacherDriveModal';
