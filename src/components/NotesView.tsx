import {
  ArrowLeft,
  Check,
  ClipboardPaste,
  ExternalLink,
  FolderOpen,
  GraduationCap,
  LayoutGrid,
  Link2,
  List,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
  WifiOff,
  X,
} from 'lucide-react';
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { getSubjectMetaById, SUBJECT_META } from '../data/subjectMeta';
import { SubjectId } from '../types';
import {
  buildDriveEmbedPreviewUrl,
  buildDriveFolderEmbedUrl,
  parseCloudDriveLink,
  sanitizeCloudHttpsUrl,
} from '../utils/cloudMediaSystem';
import { CloudMediaBrowserCard, useCloudMedia } from './CloudMediaVault';
import { useSectionAdminConfig } from '../utils/sectionAdminStore';

export interface NotesTeacherItem {
  id: string;
  name: string;
  subtitle: string;
  driveUrl?: string;
  isCustom?: boolean;
}

type NotesTeachersBySubject = Partial<Record<SubjectId, NotesTeacherItem[]>>;

const NOTES_TEACHERS_STORAGE_KEY = 'bhartea_notes_teachers_v1';

const DEFAULT_TEACHER_SEEDS: Omit<NotesTeacherItem, 'driveUrl' | 'isCustom'>[] = [
  {
    id: 'teacher-1',
    name: 'Aarav Sir',
    subtitle: 'Complete Classroom Notes',
  },
  {
    id: 'teacher-2',
    name: 'Vikram Sir',
    subtitle: 'Concepts & Derivations PDF',
  },
  {
    id: 'teacher-3',
    name: "Neha Ma'am",
    subtitle: 'Short Notes & Formula Sheets',
  },
  {
    id: 'teacher-4',
    name: 'Rohan Sir',
    subtitle: 'Solved Examples & Practice',
  },
  {
    id: 'teacher-5',
    name: 'Karan Sir',
    subtitle: 'Revision & Topper Notes',
  },
];

function createDefaultTeachersForSubject(
  subjectId: SubjectId
): NotesTeacherItem[] {
  return DEFAULT_TEACHER_SEEDS.map((seed) => ({
    id: `${subjectId}-${seed.id}`,
    name: seed.name,
    subtitle: seed.subtitle,
  }));
}

function loadTeachersStore(): Record<SubjectId, NotesTeacherItem[]> {
  const base = {} as Record<SubjectId, NotesTeacherItem[]>;
  for (const s of SUBJECT_META) {
    base[s.id] = createDefaultTeachersForSubject(s.id);
  }
  try {
    const raw = window.localStorage.getItem(NOTES_TEACHERS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as NotesTeachersBySubject;
    if (!parsed || typeof parsed !== 'object') return base;
    for (const s of SUBJECT_META) {
      const savedList = parsed[s.id];
      if (Array.isArray(savedList) && savedList.length > 0) {
        const cleaned = savedList
          .filter(
            (item): item is NotesTeacherItem =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.name === 'string' &&
              item.name.trim().length > 0
          )
          .map((item) => ({
            id: item.id,
            name: item.name.trim(),
            subtitle:
              typeof item.subtitle === 'string' && item.subtitle.trim()
                ? item.subtitle.trim()
                : 'Notes & Drive Folder',
            driveUrl:
              typeof item.driveUrl === 'string' && item.driveUrl.trim()
                ? item.driveUrl.trim()
                : undefined,
            isCustom: Boolean(item.isCustom),
          }));
        if (cleaned.length > 0) {
          base[s.id] = cleaned;
        }
      }
    }
  } catch {
    // Fallback to defaults if localStorage fails
  }
  return base;
}

function saveTeachersStore(store: Record<SubjectId, NotesTeacherItem[]>) {
  try {
    window.localStorage.setItem(
      NOTES_TEACHERS_STORAGE_KEY,
      JSON.stringify(store)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function makeNotesSlotId(subjectId: SubjectId, teacherId: string): string {
  return `notes-${subjectId}-${teacherId}`;
}

interface NotesViewProps {
  selectedSubjectId?: SubjectId;
  selectedTeacherId?: string;
  onSelectSubject: (subjectId: SubjectId) => void;
  onBackToSubjects: () => void;
  onSelectTeacher: (subjectId: SubjectId, teacherId: string) => void;
  onBackToTeachers: (subjectId: SubjectId) => void;
}

export const NotesView: React.FC<NotesViewProps> = memo(
  ({
    selectedSubjectId,
    selectedTeacherId,
    onSelectSubject,
    onBackToSubjects,
    onSelectTeacher,
    onBackToTeachers,
  }) => {
    const notesAdmin = useSectionAdminConfig('notes');
    const physics11 = SUBJECT_META.find((s) => s.id === 'physics-11')!;
    const physics12 = SUBJECT_META.find((s) => s.id === 'physics-12')!;
    const physicalChem = SUBJECT_META.find(
      (s) => s.id === 'physical-chemistry'
    )!;
    const inorganicChem = SUBJECT_META.find(
      (s) => s.id === 'inorganic-chemistry'
    )!;
    const organicChem = SUBJECT_META.find((s) => s.id === 'organic-chemistry')!;
    const maths11 = SUBJECT_META.find((s) => s.id === 'maths-11')!;
    const maths12 = SUBJECT_META.find((s) => s.id === 'maths-12')!;
    const chemistryList = [physicalChem, inorganicChem, organicChem];

    const [teachersBySubject, setTeachersBySubject] = useState<
      Record<SubjectId, NotesTeacherItem[]>
    >(() => loadTeachersStore());

    // Add Teacher UI state
    const [addFormOpen, setAddFormOpen] = useState(false);
    const [newTeacherName, setNewTeacherName] = useState('');
    const [newTeacherSubtitle, setNewTeacherSubtitle] = useState('');
    const [newTeacherDriveUrl, setNewTeacherDriveUrl] = useState('');

    // Rename Teacher UI state
    const [editingTeacherId, setEditingTeacherId] = useState<string | null>(
      null
    );
    const [editingTeacherName, setEditingTeacherName] = useState('');

    // Teacher Drive Page UI state
    const {
      isOnline,
      bridgeMode,
      config,
      setSlotBinding,
      removeSlotBinding,
      getSlotFolder,
    } = useCloudMedia();

    const [driveInput, setDriveInput] = useState('');
    const [driveError, setDriveError] = useState<string | null>(null);
    const [driveSavedToast, setDriveSavedToast] = useState(false);
    const [driveViewLayout, setDriveViewLayout] = useState<'list' | 'grid'>(
      'list'
    );
    const [iframeRefreshKey, setIframeRefreshKey] = useState(0);

    const activeSubjectMeta = selectedSubjectId
      ? getSubjectMetaById(selectedSubjectId)
      : null;

    const subjectTeachers = useMemo(
      () =>
        selectedSubjectId ? teachersBySubject[selectedSubjectId] || [] : [],
      [selectedSubjectId, teachersBySubject]
    );

    const activeTeacher = useMemo(
      () =>
        selectedTeacherId
          ? subjectTeachers.find((t) => t.id === selectedTeacherId) || null
          : null,
      [selectedTeacherId, subjectTeachers]
    );

    const activeSlotId =
      selectedSubjectId && activeTeacher
        ? makeNotesSlotId(selectedSubjectId, activeTeacher.id)
        : '';

    const activeSlotBindingRaw = activeSlotId
      ? config.slotBindings[activeSlotId]?.folderUrlOrId || ''
      : '';

    const savedDriveUrl = useMemo(() => {
      if (!activeTeacher) return '';
      return activeTeacher.driveUrl || activeSlotBindingRaw || '';
    }, [activeSlotBindingRaw, activeTeacher]);

    useEffect(() => {
      setDriveInput(savedDriveUrl);
      setDriveError(null);
      setDriveSavedToast(false);
    }, [savedDriveUrl, selectedSubjectId, selectedTeacherId]);

    useEffect(() => {
      setAddFormOpen(false);
      setEditingTeacherId(null);
    }, [selectedSubjectId]);

    const persistTeachers = useCallback(
      (
        updater: (
          prev: Record<SubjectId, NotesTeacherItem[]>
        ) => Record<SubjectId, NotesTeacherItem[]>
      ) => {
        setTeachersBySubject((prev) => {
          const next = updater(prev);
          saveTeachersStore(next);
          return next;
        });
      },
      []
    );

    const handleAddTeacher = (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedSubjectId) return;
      const cleanName = newTeacherName.trim();
      if (!cleanName) return;

      const cleanSub =
        newTeacherSubtitle.trim() || 'Handwritten Notes & Drive PDFs';
      const cleanLink = newTeacherDriveUrl.trim();
      const newId = `${selectedSubjectId}-custom-${Date.now()}`;

      if (cleanLink) {
        const parsed = parseCloudDriveLink(cleanLink);
        if (parsed.type !== 'invalid') {
          setSlotBinding(
            makeNotesSlotId(selectedSubjectId, newId),
            cleanLink,
            cleanName
          );
        }
      }

      persistTeachers((prev) => ({
        ...prev,
        [selectedSubjectId]: [
          ...(prev[selectedSubjectId] || []),
          {
            id: newId,
            name: cleanName,
            subtitle: cleanSub,
            driveUrl: cleanLink || undefined,
            isCustom: true,
          },
        ],
      }));

      setNewTeacherName('');
      setNewTeacherSubtitle('');
      setNewTeacherDriveUrl('');
      setAddFormOpen(false);
    };

    const handleSaveTeacherRename = (teacherId: string) => {
      if (!selectedSubjectId) return;
      const clean = editingTeacherName.trim();
      if (!clean) {
        setEditingTeacherId(null);
        return;
      }
      persistTeachers((prev) => ({
        ...prev,
        [selectedSubjectId]: (prev[selectedSubjectId] || []).map((t) =>
          t.id === teacherId ? { ...t, name: clean } : t
        ),
      }));
      setEditingTeacherId(null);
    };

    const handleDeleteTeacher = (teacherId: string) => {
      if (!selectedSubjectId) return;
      removeSlotBinding(makeNotesSlotId(selectedSubjectId, teacherId));
      persistTeachers((prev) => ({
        ...prev,
        [selectedSubjectId]: (prev[selectedSubjectId] || []).filter(
          (t) => t.id !== teacherId
        ),
      }));
    };

    const handleSaveDriveLink = (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (!selectedSubjectId || !activeTeacher) return;

      const trimmed = driveInput.trim();
      if (!trimmed) {
        setDriveError('Pehle Google Drive folder ya file ka link paste karein.');
        return;
      }

      const parsed = parseCloudDriveLink(trimmed);
      if (parsed.type === 'invalid') {
        setDriveError(
          'Valid Google Drive folder link, file link ya URL paste karein.'
        );
        return;
      }

      setDriveError(null);
      setSlotBinding(activeSlotId, trimmed, activeTeacher.name);
      persistTeachers((prev) => ({
        ...prev,
        [selectedSubjectId]: (prev[selectedSubjectId] || []).map((t) =>
          t.id === activeTeacher.id ? { ...t, driveUrl: trimmed } : t
        ),
      }));
      setDriveSavedToast(true);
      setIframeRefreshKey((k) => k + 1);
      window.setTimeout(() => setDriveSavedToast(false), 2200);
    };

    const handlePasteFromClipboard = async () => {
      try {
        if (navigator.clipboard?.readText) {
          const text = await navigator.clipboard.readText();
          if (text && text.trim()) {
            setDriveInput(text.trim());
            setDriveError(null);
            return;
          }
        }
      } catch {
        // Clipboard permission denied or unavailable; focus input instead
      }
      const inputEl = document.getElementById(
        'notes-teacher-drive-input'
      ) as HTMLInputElement | null;
      inputEl?.focus();
    };

    const handleClearDriveLink = () => {
      if (!selectedSubjectId || !activeTeacher) return;
      setDriveInput('');
      setDriveError(null);
      removeSlotBinding(activeSlotId);
      persistTeachers((prev) => ({
        ...prev,
        [selectedSubjectId]: (prev[selectedSubjectId] || []).map((t) =>
          t.id === activeTeacher.id ? { ...t, driveUrl: undefined } : t
        ),
      }));
    };

    const parsedSavedDrive = useMemo(() => {
      if (!savedDriveUrl) return null;
      return parseCloudDriveLink(savedDriveUrl);
    }, [savedDriveUrl]);

    const directIframeUrl = useMemo(() => {
      if (!parsedSavedDrive || parsedSavedDrive.type === 'invalid') return null;
      if (parsedSavedDrive.type === 'drive-folder') {
        const base = buildDriveFolderEmbedUrl(parsedSavedDrive.folderId);
        return driveViewLayout === 'grid'
          ? base.replace(/#list$/, '#grid')
          : base;
      }
      if (parsedSavedDrive.type === 'drive-file') {
        return buildDriveEmbedPreviewUrl(parsedSavedDrive.fileId);
      }
      if (parsedSavedDrive.type === 'direct-url') {
        return sanitizeCloudHttpsUrl(parsedSavedDrive.url) || null;
      }
      return null;
    }, [driveViewLayout, parsedSavedDrive]);

    const externalDriveUrl = useMemo(() => {
      if (!parsedSavedDrive || parsedSavedDrive.type === 'invalid') return null;
      if (
        parsedSavedDrive.type === 'drive-folder' ||
        parsedSavedDrive.type === 'drive-file'
      ) {
        return sanitizeCloudHttpsUrl(parsedSavedDrive.originalUrl) || null;
      }
      if (parsedSavedDrive.type === 'direct-url') {
        return sanitizeCloudHttpsUrl(parsedSavedDrive.url) || null;
      }
      return null;
    }, [parsedSavedDrive]);

    // LEVEL 1: Subjects Grid ONLY (Exact Home Layout, No Banners / No Mentor Box)
    if (!selectedSubjectId) {
      return (
        <main className="w-full px-3 sm:px-5 lg:px-6 pt-6 sm:pt-8 pb-20">
          <section
            aria-label="Notes Subjects"
            className="w-full space-y-3 sm:space-y-3.5"
          >
            {/* Physics Row (2 Columns on 1 Line) */}
            {notesAdmin.notesShowPhysics && (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full">
                {[physics11, physics12].map((subject) => (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => onSelectSubject(subject.id)}
                    style={
                      notesAdmin.homePhysicsBg
                        ? {
                            background: notesAdmin.homePhysicsBg,
                            borderColor: 'rgba(255,255,255,0.28)',
                          }
                        : undefined
                    }
                    className="w-full h-auto min-h-[52px] sm:min-h-[58px] px-4 sm:px-6 py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-[#2563EB] via-[#1D4ED8] to-[#17398E] hover:from-[#3B82F6] hover:via-[#2563EB] hover:to-[#1D4ED8] border border-blue-400/70 shadow-[0_8px_22px_rgba(29,78,216,0.35),inset_0_1px_0_rgba(255,255,255,0.18)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all duration-150 flex items-center justify-center text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    <span className="text-[clamp(0.95rem,2.7vw,1.22rem)] font-bold text-white tracking-wide leading-snug">
                      {notesAdmin.homeSubjectLabels[subject.id] || subject.name}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Chemistry Section (3 Lines — Centered Between the Two Physics Boxes Above) */}
            {notesAdmin.notesShowChemistry && (
              <div className="flex flex-col items-center gap-3 sm:gap-3.5 w-full">
                {chemistryList.map((subject) => (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => onSelectSubject(subject.id)}
                    style={
                      notesAdmin.homeChemistryBg
                        ? {
                            background: notesAdmin.homeChemistryBg,
                            borderColor: 'rgba(255,255,255,0.28)',
                          }
                        : undefined
                    }
                    className="w-[76%] sm:w-[62%] lg:w-[52%] mx-auto h-auto min-h-[52px] sm:min-h-[58px] px-4 sm:px-6 py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-[#109B68] via-[#0B7B52] to-[#064E37] hover:from-[#14B87A] hover:via-[#0E9262] hover:to-[#086346] border border-emerald-400/65 shadow-[0_8px_22px_rgba(6,78,59,0.4),inset_0_1px_0_rgba(255,255,255,0.15)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.995] transition-all duration-150 flex items-center justify-center text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    <span className="text-[clamp(0.9rem,2.5vw,1.2rem)] font-bold text-white tracking-wide leading-snug whitespace-nowrap">
                      {notesAdmin.homeSubjectLabels[subject.id] || subject.name}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Mathematics Row (2 Columns on 1 Line) */}
            {notesAdmin.notesShowMaths && (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full">
                {[maths11, maths12].map((subject) => (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => onSelectSubject(subject.id)}
                    style={
                      notesAdmin.homeMathsBg
                        ? {
                            background: notesAdmin.homeMathsBg,
                            borderColor: 'rgba(255,255,255,0.28)',
                          }
                        : undefined
                    }
                    className="w-full h-auto min-h-[52px] sm:min-h-[58px] px-4 sm:px-6 py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-[#D95B16] via-[#B5430D] to-[#7F2A09] hover:from-[#EA6820] hover:via-[#C94D12] hover:to-[#96330C] border border-orange-400/70 shadow-[0_8px_22px_rgba(180,67,13,0.38),inset_0_1px_0_rgba(255,255,255,0.16)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all duration-150 flex items-center justify-center text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                  >
                    <span className="text-[clamp(0.95rem,2.7vw,1.22rem)] font-bold text-white tracking-wide leading-snug">
                      {notesAdmin.homeSubjectLabels[subject.id] || subject.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </main>
      );
    }

    // LEVEL 2: Multiple Teachers List For Selected Subject
    if (!selectedTeacherId || !activeTeacher) {
      return (
        <main className="w-full max-w-4xl mx-auto px-3 sm:px-5 lg:px-6 pt-4 sm:pt-6 pb-20 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-[#0B0F1A] border border-white/10 p-3.5 sm:p-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onBackToSubjects}
                aria-label="Back to All Subjects"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/15 text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold text-amber-300 tracking-wide truncate">
                  {activeSubjectMeta?.name}
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-400">
                  Select Teacher · {subjectTeachers.length} Teachers Available
                </p>
              </div>
            </div>

            {notesAdmin.notesShowAddTeacherBtn && (
              <button
                type="button"
                onClick={() => setAddFormOpen((prev) => !prev)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {addFormOpen ? (
                  <>
                    <X className="w-3.5 h-3.5" />
                    <span>Close</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add Teacher</span>
                  </>
                )}
              </button>
            )}
          </div>

          {notesAdmin.notesShowAddTeacherBtn && addFormOpen && (
            <form
              onSubmit={handleAddTeacher}
              className="rounded-2xl bg-[#0D1326] border border-amber-400/35 p-4 space-y-3"
            >
              <h3 className="text-xs sm:text-sm font-bold text-amber-300 uppercase tracking-wider">
                New Teacher Add Karein
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={newTeacherName}
                  onChange={(e) => setNewTeacherName(e.target.value)}
                  placeholder="Teacher Name (e.g. Pankaj Sir)"
                  required
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#060912] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  value={newTeacherSubtitle}
                  onChange={(e) => setNewTeacherSubtitle(e.target.value)}
                  placeholder="Notes Tag (e.g. Handwritten Class Notes)"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#060912] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <input
                type="text"
                value={newTeacherDriveUrl}
                onChange={(e) => setNewTeacherDriveUrl(e.target.value)}
                placeholder="Optional: Google Drive Folder Link Paste Karein"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#060912] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddFormOpen(false)}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Save Teacher</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {subjectTeachers.map((teacher, index) => {
              const slotId = makeNotesSlotId(selectedSubjectId, teacher.id);
              const hasLink = Boolean(
                teacher.driveUrl ||
                  config.slotBindings[slotId]?.folderUrlOrId ||
                  getSlotFolder(slotId)
              );
              const isEditing = editingTeacherId === teacher.id;

              return (
                <div
                  key={teacher.id}
                  className="rounded-2xl bg-[#0B0F1A] border border-white/10 hover:border-amber-400/50 transition-colors p-3.5 sm:p-4 flex items-center justify-between gap-2.5"
                >
                  {isEditing ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={editingTeacherName}
                        onChange={(e) => setEditingTeacherName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleSaveTeacherRename(teacher.id);
                          }
                          if (e.key === 'Escape') {
                            setEditingTeacherId(null);
                          }
                        }}
                        autoFocus
                        className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#060912] border border-amber-400/60 text-sm text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveTeacherRename(teacher.id)}
                        aria-label="Save teacher name"
                        className="w-9 h-9 rounded-xl bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectTeacher(selectedSubjectId, teacher.id)
                      }
                      className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                    >
                      <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400/20 to-orange-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0 font-extrabold text-sm">
                        <GraduationCap className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm sm:text-base font-bold text-white truncate">
                            {teacher.name}
                          </span>
                          <span className="text-[10px] font-mono-tabular text-slate-500 shrink-0">
                            #{index + 1}
                          </span>
                        </div>
                        <p className="text-[11px] sm:text-xs text-slate-400 truncate mt-0.5">
                          {teacher.subtitle}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 mt-1.5 text-[10.5px] font-bold ${
                            hasLink ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          <FolderOpen className="w-3 h-3" aria-hidden="true" />
                          <span>
                            {hasLink
                              ? 'Drive Folder Linked · Open'
                              : 'Open & Paste Drive Link'}
                          </span>
                        </span>
                      </div>
                    </button>
                  )}

                  {!isEditing && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTeacherId(teacher.id);
                          setEditingTeacherName(teacher.name);
                        }}
                        aria-label={`Rename ${teacher.name}`}
                        title="Rename Teacher"
                        className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-amber-300 flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {subjectTeachers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTeacher(teacher.id)}
                          aria-label={`Remove ${teacher.name}`}
                          title="Remove Teacher"
                          className="w-8 h-8 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </main>
      );
    }

    // LEVEL 3: Selected Teacher Drive Page (Paste Drive Link -> Show Content Instantly)
    return (
      <main className="w-full max-w-5xl mx-auto px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-20 space-y-4">
        {/* Sub-Header: Back to Teachers + Teacher Name */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-[#0B0F1A] border border-white/10 p-3.5 sm:p-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => onBackToTeachers(selectedSubjectId)}
              aria-label="Back to Teachers List"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/15 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-amber-300 truncate">
                {activeTeacher.name}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                {activeSubjectMeta?.name} · {activeTeacher.subtitle}
              </p>
            </div>
          </div>

          {externalDriveUrl && (
            <a
              href={externalDriveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-cyan-300 inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open in Drive</span>
            </a>
          )}
        </div>

        {/* Copy-Paste Google Drive Folder / File Link Card */}
        {notesAdmin.notesShowDriveEditor && (
          <form
            onSubmit={handleSaveDriveLink}
            className="rounded-2xl bg-[#0B1120] border border-amber-400/35 p-3.5 sm:p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-200">
                <Link2 className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Google Drive Folder / File Link Paste Karein</span>
              </div>
              {driveSavedToast && (
                <span className="text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved &amp; Loaded</span>
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1 flex items-center">
                <input
                  id="notes-teacher-drive-input"
                  type="text"
                  value={driveInput}
                  onChange={(e) => {
                    setDriveInput(e.target.value);
                    if (driveError) setDriveError(null);
                  }}
                  placeholder="https://drive.google.com/drive/folders/..."
                  aria-label="Google Drive Folder or File Link"
                  className="w-full min-h-[44px] pl-3.5 pr-20 py-2 rounded-xl bg-[#060912] border border-white/15 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => {
                    void handlePasteFromClipboard();
                  }}
                  className="absolute right-1.5 min-h-[32px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>Paste</span>
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm cursor-pointer transition-colors"
                >
                  Show Content
                </button>
                {savedDriveUrl && (
                  <button
                    type="button"
                    onClick={handleClearDriveLink}
                    aria-label="Clear saved Drive link"
                    title="Clear Link"
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/15 hover:border-rose-400/40 text-slate-300 hover:text-rose-200 text-xs font-bold cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Google Drive folder ki sharing{' '}
              <span className="text-slate-200 font-semibold">
                &quot;Anyone with the link&quot;
              </span>{' '}
              rakhein aur link yahan paste karein — bina kisi API/OAuth integration
              ke saara folder content niche dikh jayega.
            </p>

            {driveError && (
              <p className="text-xs font-semibold text-rose-300">{driveError}</p>
            )}
          </form>
        )}

        {/* Drive Content Area */}
        {!savedDriveUrl ? (
          <div className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-6 sm:p-8 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center mx-auto">
              <FolderOpen className="w-6 h-6" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white">
              {activeTeacher.name} Ka Drive Folder Paste Karein
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
              Upar box mein Google Drive folder link paste karke{' '}
              <span className="text-amber-300 font-semibold">Show Content</span>{' '}
              par click karein. Us folder ke andar jitne bhi PDFs, sub-folders
              aur notes honge sab yahin show ho jayenge.
            </p>
          </div>
        ) : bridgeMode !== 'none' ? (
          <CloudMediaBrowserCard
            key={`bridge-${activeSlotId}-${savedDriveUrl}`}
            slotId={activeSlotId}
            folderIdOrUrl={savedDriveUrl}
            title={`${activeTeacher.name} · Drive Content`}
            allowLocalUpload
          />
        ) : !isOnline ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#0B0F1A] border border-amber-400/35 p-6 text-center space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-300 flex items-center justify-center mx-auto">
                <WifiOff className="w-5 h-5" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                Internet Open Karo
              </h3>
              <p className="text-xs text-slate-300 max-w-md mx-auto">
                Drive folder content dekhne ke liye internet chalu karein.
                Offline saved PDFs niche available hain.
              </p>
            </div>
            <CloudMediaBrowserCard
              slotId={activeSlotId}
              title={`${activeTeacher.name} · Offline Saved Notes`}
              allowLocalUpload
            />
          </div>
        ) : directIframeUrl ? (
          <section className="rounded-2xl bg-[#0B0F1A] border border-white/15 overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
            <div className="px-3.5 py-2.5 bg-[#0E1528] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FolderOpen className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-white truncate">
                  {activeTeacher.name} · Drive Content
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {parsedSavedDrive?.type === 'drive-folder' && (
                  <div className="inline-flex rounded-lg bg-[#060912] border border-white/10 p-0.5">
                    <button
                      type="button"
                      onClick={() => setDriveViewLayout('list')}
                      aria-label="List view"
                      className={`px-2 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                        driveViewLayout === 'list'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <List className="w-3 h-3" />
                      <span>List</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDriveViewLayout('grid')}
                      aria-label="Grid view"
                      className={`px-2 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                        driveViewLayout === 'grid'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <LayoutGrid className="w-3 h-3" />
                      <span>Grid</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setIframeRefreshKey((k) => k + 1)}
                  aria-label="Refresh Drive content"
                  className="min-h-[30px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-bold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Reload</span>
                </button>
              </div>
            </div>

            <iframe
              key={`${directIframeUrl}-${iframeRefreshKey}`}
              src={directIframeUrl}
              title={`${activeTeacher.name} Google Drive Notes`}
              className="w-full h-[68vh] min-h-[460px] border-0 bg-white block"
              allow="autoplay"
            />
          </section>
        ) : (
          <CloudMediaBrowserCard
            slotId={activeSlotId}
            folderIdOrUrl={savedDriveUrl}
            title={`${activeTeacher.name} · Drive Content`}
            allowLocalUpload
          />
        )}
      </main>
    );
  }
);

NotesView.displayName = 'NotesView';
