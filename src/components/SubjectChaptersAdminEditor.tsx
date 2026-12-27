import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { getSubjectById } from '../data/curriculum';
import { SUBJECT_META } from '../data/subjectMeta';
import { SubjectId } from '../types';
import {
  buildOrderedChapterList,
  ChapterAdminSlice,
  ChapterBoxColors,
  ExtraChapterItem,
  resolveChapterBoxColors,
} from '../utils/sectionAdminStore';
import { RgbColorTrigger } from './TopBarThemeSystem';

export type ChapterTargetKey = 'subject' | 'pyq-subject';

interface SubjectChaptersAdminEditorProps {
  targetKey: ChapterTargetKey;
  slice: ChapterAdminSlice;
  onChangeSlice: (updater: (prev: ChapterAdminSlice) => ChapterAdminSlice) => void;
  subjectId: SubjectId;
  onChangeSubjectId: (next: SubjectId) => void;
}

const BOX_COLOR_PRESETS: {
  name: string;
  outer: string;
  inner: string;
  text: string;
}[] = [
  { name: 'Default', outer: '', inner: '', text: '' },
  { name: 'Blue', outer: '#3B82F6', inner: '#0B1633', text: '#FFFFFF' },
  { name: 'Emerald', outer: '#10B981', inner: '#062018', text: '#ECFDF5' },
  { name: 'Gold', outer: '#F59E0B', inner: '#1F1607', text: '#FEF3C7' },
  { name: 'Violet', outer: '#A855F7', inner: '#1B0D2E', text: '#FAF5FF' },
  { name: 'Rose', outer: '#F43F5E', inner: '#250A14', text: '#FFF1F2' },
  { name: 'Cyan', outer: '#06B6D4', inner: '#06202A', text: '#ECFEFF' },
];

export const SubjectChaptersAdminEditor: React.FC<SubjectChaptersAdminEditorProps> = ({
  targetKey,
  slice,
  onChangeSlice,
  subjectId,
  onChangeSubjectId,
}) => {
  const [colorScope, setColorScope] = useState<'global' | 'subject'>('global');
  const [expandedColorId, setExpandedColorId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newLink, setNewLink] = useState('');
  const [newScope, setNewScope] = useState<'this' | 'all'>('this');
  const [addError, setAddError] = useState<string | null>(null);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const selectedSubject = useMemo(() => getSubjectById(subjectId), [subjectId]);

  const matchingExtraChapters = useMemo(
    () =>
      slice.subjectExtraChapters.filter(
        (ch) => ch.subjectId === 'all' || ch.subjectId === subjectId
      ),
    [slice.subjectExtraChapters, subjectId]
  );

  const orderedEntries = useMemo(
    () =>
      buildOrderedChapterList(
        slice.subjectChapterOrder[subjectId],
        selectedSubject.chapters,
        matchingExtraChapters
      ),
    [slice.subjectChapterOrder, subjectId, selectedSubject.chapters, matchingExtraChapters]
  );

  const hasCustomOrder = Boolean(
    slice.subjectChapterOrder[subjectId] &&
      slice.subjectChapterOrder[subjectId].length > 0
  );

  const subjectColors = slice.subjectBoxColorsBySubject[subjectId] || {};

  const previewColors = resolveChapterBoxColors(
    slice,
    subjectId,
    '__preview__'
  );

  const activeScopeOuter =
    colorScope === 'subject'
      ? subjectColors.outer || ''
      : slice.subjectChapterOuterColor || '';
  const activeScopeInner =
    colorScope === 'subject'
      ? subjectColors.inner || ''
      : slice.subjectChapterInnerColor || '';
  const activeScopeText =
    colorScope === 'subject'
      ? subjectColors.text || ''
      : slice.subjectChapterTextColor || '';

  const updateScopeColors = (patch: Partial<ChapterBoxColors>) => {
    onChangeSlice((prev) => {
      if (colorScope === 'global') {
        return {
          ...prev,
          subjectChapterOuterColor:
            patch.outer !== undefined ? patch.outer : prev.subjectChapterOuterColor,
          subjectChapterInnerColor:
            patch.inner !== undefined ? patch.inner : prev.subjectChapterInnerColor,
          subjectChapterTextColor:
            patch.text !== undefined ? patch.text : prev.subjectChapterTextColor,
        };
      }
      const existing = prev.subjectBoxColorsBySubject[subjectId] || {};
      const next: ChapterBoxColors = {
        ...existing,
        ...patch,
      };
      const cleaned: ChapterBoxColors = {};
      if (next.outer) cleaned.outer = next.outer;
      if (next.inner) cleaned.inner = next.inner;
      if (next.text) cleaned.text = next.text;
      const nextMap = { ...prev.subjectBoxColorsBySubject };
      if (Object.keys(cleaned).length > 0) {
        nextMap[subjectId] = cleaned;
      } else {
        delete nextMap[subjectId];
      }
      return {
        ...prev,
        subjectBoxColorsBySubject: nextMap,
      };
    });
  };

  const updatePerChapterColor = (
    chapterId: string,
    patch: Partial<ChapterBoxColors>
  ) => {
    onChangeSlice((prev) => {
      const existing = prev.subjectChapterBoxColors[chapterId] || {};
      const merged: ChapterBoxColors = { ...existing, ...patch };
      const cleaned: ChapterBoxColors = {};
      if (merged.outer) cleaned.outer = merged.outer;
      if (merged.inner) cleaned.inner = merged.inner;
      if (merged.text) cleaned.text = merged.text;
      const nextMap = { ...prev.subjectChapterBoxColors };
      if (Object.keys(cleaned).length > 0) {
        nextMap[chapterId] = cleaned;
      } else {
        delete nextMap[chapterId];
      }
      return {
        ...prev,
        subjectChapterBoxColors: nextMap,
      };
    });
  };

  const moveEntry = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= orderedEntries.length) return;
    const ids = orderedEntries.map((entry) => entry.id);
    const [moved] = ids.splice(idx, 1);
    ids.splice(nextIdx, 0, moved);
    onChangeSlice((prev) => ({
      ...prev,
      subjectChapterOrder: {
        ...prev.subjectChapterOrder,
        [subjectId]: ids,
      },
    }));
  };

  const resetSubjectOrder = () => {
    onChangeSlice((prev) => {
      const nextOrder = { ...prev.subjectChapterOrder };
      delete nextOrder[subjectId];
      return {
        ...prev,
        subjectChapterOrder: nextOrder,
      };
    });
  };

  const toggleBuiltInChapterHidden = (chapterId: string) => {
    onChangeSlice((prev) => {
      const hidden = prev.subjectHiddenChapterIds.includes(chapterId);
      return {
        ...prev,
        subjectHiddenChapterIds: hidden
          ? prev.subjectHiddenChapterIds.filter((id) => id !== chapterId)
          : [...prev.subjectHiddenChapterIds, chapterId],
      };
    });
  };

  const handleAddChapter = () => {
    const trimmedName = newName.trim();
    if (!trimmedName) {
      setAddError('Pehle chapter ka naam likhein.');
      return;
    }
    setAddError(null);
    const extra: ExtraChapterItem = {
      id: `extra-chap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      subjectId: newScope === 'all' ? 'all' : subjectId,
      orderLabel: newLabel.trim().slice(0, 8) || '',
      name: trimmedName.slice(0, 80),
      linkUrl: newLink.trim().slice(0, 500),
      enabled: true,
    };
    onChangeSlice((prev) => {
      const nextOrder = { ...prev.subjectChapterOrder };
      if (nextOrder[subjectId] && nextOrder[subjectId].length > 0) {
        nextOrder[subjectId] = [...nextOrder[subjectId], extra.id];
      }
      return {
        ...prev,
        subjectExtraChapters: [...prev.subjectExtraChapters, extra],
        subjectChapterOrder: nextOrder,
      };
    });
    setNewName('');
    setNewLabel('');
    setNewLink('');
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  const updateExtraChapter = (
    id: string,
    patch: Partial<ExtraChapterItem>
  ) => {
    onChangeSlice((prev) => ({
      ...prev,
      subjectExtraChapters: prev.subjectExtraChapters.map((ch) =>
        ch.id === id ? { ...ch, ...patch } : ch
      ),
    }));
  };

  const removeExtraChapter = (id: string) => {
    onChangeSlice((prev) => {
      const nextOrder: Record<string, string[]> = {};
      for (const [k, list] of Object.entries(prev.subjectChapterOrder)) {
        nextOrder[k] = list.filter((cid) => cid !== id);
      }
      const nextColors = { ...prev.subjectChapterBoxColors };
      delete nextColors[id];
      return {
        ...prev,
        subjectExtraChapters: prev.subjectExtraChapters.filter(
          (ch) => ch.id !== id
        ),
        subjectChapterOrder: nextOrder,
        subjectChapterBoxColors: nextColors,
      };
    });
    if (expandedColorId === id) setExpandedColorId(null);
  };

  const targetLabel = targetKey === 'pyq-subject' ? '1015 PYQ' : '1001 Home';

  return (
    <div className="space-y-3.5">
      {/* Subject Picker */}
      <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold text-white">
              {targetLabel} · Subject Chapters Manager
            </div>
            <div className="text-[10.5px] text-slate-400">
              Rename, Add, Reorder aur Chapter Box Outer/Inner Color edit karein
            </div>
          </div>
        </div>
        <select
          value={subjectId}
          onChange={(e) => {
            onChangeSubjectId(e.target.value as SubjectId);
            setExpandedColorId(null);
          }}
          aria-label="Select subject to manage chapters"
          className="w-full h-9 px-3 rounded-xl bg-black/60 border border-amber-400/45 text-xs font-extrabold text-amber-200 focus:outline-none focus:border-amber-400"
        >
          {SUBJECT_META.map((sub) => (
            <option key={sub.id} value={sub.id}>
              {sub.name}
            </option>
          ))}
        </select>

        {/* Display toggles */}
        <div className="pt-1 space-y-1 border-t border-white/5">
          <div className="flex items-center justify-between gap-2 py-1">
            <span className="text-xs font-semibold text-slate-200">
              Chapter Numbers (01, 02, ...)
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={slice.subjectShowChapterNumbers}
              onClick={() =>
                onChangeSlice((p) => ({
                  ...p,
                  subjectShowChapterNumbers: !p.subjectShowChapterNumbers,
                }))
              }
              className={`px-3 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer shrink-0 ${
                slice.subjectShowChapterNumbers
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-white/5 border-white/15 text-slate-400'
              }`}
            >
              {slice.subjectShowChapterNumbers ? 'SHOW' : 'HIDE'}
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 py-1">
            <span className="text-xs font-semibold text-slate-200">
              &quot;Offline Ready&quot; &amp; PDF Badges
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={slice.subjectShowOfflineBadge}
              onClick={() =>
                onChangeSlice((p) => ({
                  ...p,
                  subjectShowOfflineBadge: !p.subjectShowOfflineBadge,
                }))
              }
              className={`px-3 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer shrink-0 ${
                slice.subjectShowOfflineBadge
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-white/5 border-white/15 text-slate-400'
              }`}
            >
              {slice.subjectShowOfflineBadge ? 'SHOW' : 'HIDE'}
            </button>
          </div>
        </div>
      </div>

      {/* Chapter Box Outer & Inner Colors */}
      <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs sm:text-sm font-extrabold text-white">
              Chapter Box Colors (Outer &amp; Inner)
            </div>
            <div className="text-[10.5px] text-slate-400">
              Outer = border color · Inner = box background color
            </div>
          </div>
          <div className="flex items-center gap-1 bg-black/60 p-0.5 rounded-lg border border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => setColorScope('global')}
              className={`px-2 py-1 rounded-md text-[10px] font-extrabold cursor-pointer ${
                colorScope === 'global'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setColorScope('subject')}
              className={`px-2 py-1 rounded-md text-[10px] font-extrabold cursor-pointer ${
                colorScope === 'subject'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              This Subject
            </button>
          </div>
        </div>

        {/* Live Chapter Box Preview */}
        <div
          style={{
            backgroundColor: previewColors.innerColor || '#0B0F1A',
            borderColor: previewColors.outerColor || 'rgba(255,255,255,0.12)',
            borderWidth: previewColors.outerColor ? '2px' : '1px',
            boxShadow: previewColors.outerColor
              ? `0 0 0 1px ${previewColors.outerColor}45`
              : undefined,
          }}
          className="rounded-2xl px-3.5 py-2.5 flex items-center gap-3 border transition-colors"
        >
          {slice.subjectShowChapterNumbers && (
            <span
              style={
                previewColors.outerColor
                  ? {
                      borderColor: previewColors.outerColor,
                      color: previewColors.textColor || previewColors.outerColor,
                    }
                  : undefined
              }
              className="w-8 h-8 rounded-lg border border-white/20 bg-white/5 font-mono-tabular text-xs font-bold text-slate-200 flex items-center justify-center shrink-0"
            >
              01
            </span>
          )}
          <span
            style={{ color: previewColors.textColor || '#FFFFFF' }}
            className="text-xs sm:text-sm font-bold truncate flex-1"
          >
            Preview Chapter Name Box ({selectedSubject.name})
          </span>
        </div>

        {/* Color Presets */}
        <div className="flex flex-wrap gap-1.5">
          {BOX_COLOR_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() =>
                updateScopeColors({
                  outer: preset.outer,
                  inner: preset.inner,
                  text: preset.text,
                })
              }
              className="px-2 py-1 rounded-lg bg-black/60 hover:bg-white/10 border border-white/15 text-[10.5px] font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="w-3 h-3 rounded-sm border-2 shrink-0"
                style={{
                  backgroundColor: preset.inner || '#0B0F1A',
                  borderColor: preset.outer || '#64748B',
                }}
              />
              <span>{preset.name}</span>
            </button>
          ))}
        </div>

        {/* Outer / Inner / Text RGB Triggers */}
        <div className="grid grid-cols-3 gap-1.5">
          <RgbColorTrigger
            compact
            label="Outer Color"
            subtitle={`${targetLabel} · ${colorScope === 'subject' ? selectedSubject.name : 'All'} Border`}
            value={activeScopeOuter}
            fallbackHex="#3B82F6"
            resetValue=""
            placeholder="Default"
            onChange={(v) => updateScopeColors({ outer: v })}
          />
          <RgbColorTrigger
            compact
            label="Inner Color"
            subtitle={`${targetLabel} · ${colorScope === 'subject' ? selectedSubject.name : 'All'} Fill`}
            value={activeScopeInner}
            fallbackHex="#0B1633"
            resetValue=""
            placeholder="Default"
            onChange={(v) => updateScopeColors({ inner: v })}
          />
          <RgbColorTrigger
            compact
            label="Text Color"
            subtitle={`${targetLabel} · ${colorScope === 'subject' ? selectedSubject.name : 'All'} Text`}
            value={activeScopeText}
            fallbackHex="#FFFFFF"
            resetValue=""
            placeholder="White"
            onChange={(v) => updateScopeColors({ text: v })}
          />
        </div>
      </div>

      {/* Add New Chapter Card */}
      <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-emerald-400/30 p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs sm:text-sm font-extrabold text-emerald-300">
            Naya Chapter Jodein (Add Chapter)
          </div>
          {addedFeedback && (
            <span className="text-[11px] font-bold text-emerald-300">
              Chapter Add Ho Gaya!
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            maxLength={8}
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="No."
            className="w-12 h-8 px-1.5 rounded-lg bg-black/60 border border-white/15 text-xs font-mono-tabular font-bold text-amber-300 text-center placeholder:text-slate-500"
          />
          <input
            type="text"
            maxLength={80}
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              if (addError) setAddError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddChapter();
              }
            }}
            placeholder="Naye chapter ka naam likhein..."
            className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
          />
          <button
            type="button"
            onClick={handleAddChapter}
            className="h-8 px-3 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
        {addError && (
          <p className="text-[11px] font-semibold text-rose-300">{addError}</p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <select
            value={newScope}
            onChange={(e) => setNewScope(e.target.value as 'this' | 'all')}
            aria-label="New chapter subject scope"
            className="h-8 px-2 rounded-lg bg-black/60 border border-white/15 text-[11px] font-semibold text-slate-200"
          >
            <option value="this">Only {selectedSubject.name}</option>
            <option value="all">All Subjects</option>
          </select>
          <input
            type="url"
            value={newLink}
            onChange={(e) => setNewLink(e.target.value)}
            placeholder="Optional https:// PDF or Drive link"
            className="h-8 px-2 rounded-lg bg-black/60 border border-white/15 text-[11px] text-white placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* Unified Chapters List: Rename, Reorder, Hide/Delete & Per-Chapter Colors */}
      <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs sm:text-sm font-extrabold text-white">
              Chapters List ({orderedEntries.length})
            </span>
            <p className="text-[10.5px] text-slate-400">
              Naam badlein, Up/Down se reorder karein, ya har box ka alag Outer/Inner color rakhein
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {hasCustomOrder && (
              <button
                type="button"
                onClick={resetSubjectOrder}
                className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-[10px] font-bold text-sky-300 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset Order</span>
              </button>
            )}
            {slice.subjectHiddenChapterIds.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onChangeSlice((p) => ({ ...p, subjectHiddenChapterIds: [] }))
                }
                className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-[10px] font-bold text-amber-300 cursor-pointer"
              >
                Show All
              </button>
            )}
          </div>
        </div>

        <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-0.5">
          {orderedEntries.map((entry, idx) => {
            const isExtra = entry.kind === 'extra';
            const chapterId = entry.id;
            const isVisible = isExtra
              ? entry.extra.enabled
              : !slice.subjectHiddenChapterIds.includes(chapterId);
            const isColorOpen = expandedColorId === chapterId;
            const perChapColors = slice.subjectChapterBoxColors[chapterId] || {};
            const effectiveColors = resolveChapterBoxColors(
              slice,
              subjectId,
              chapterId,
              isExtra
                ? {
                    outerColor: entry.extra.outerColor,
                    innerColor: entry.extra.innerColor,
                    textColor: entry.extra.textColor,
                  }
                : undefined
            );
            const hasPerColor = Boolean(
              perChapColors.outer || perChapColors.inner || perChapColors.text
            );

            return (
              <div
                key={chapterId}
                className={`rounded-xl bg-black/60 border p-2 space-y-2 ${
                  isExtra ? 'border-amber-400/35' : 'border-white/10'
                } ${!isVisible ? 'opacity-65' : ''}`}
              >
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-mono-tabular font-bold text-slate-400 w-5 text-center shrink-0">
                    {isExtra && entry.extra.orderLabel.trim()
                      ? entry.extra.orderLabel.trim().slice(0, 3)
                      : String(idx + 1).padStart(2, '0')}
                  </span>

                  <input
                    type="text"
                    maxLength={80}
                    value={
                      isExtra
                        ? entry.extra.name
                        : (slice.subjectRenamedChapters[chapterId] ?? '')
                    }
                    placeholder={isExtra ? 'Chapter name...' : entry.chapter.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (isExtra) {
                        updateExtraChapter(chapterId, { name: val });
                      } else {
                        onChangeSlice((p) => {
                          const next = { ...p.subjectRenamedChapters };
                          if (val.length === 0) {
                            delete next[chapterId];
                          } else {
                            next[chapterId] = val;
                          }
                          return { ...p, subjectRenamedChapters: next };
                        });
                      }
                    }}
                    className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/10 text-xs font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />

                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveEntry(idx, -1)}
                    aria-label="Move chapter up"
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderedEntries.length - 1}
                    onClick={() => moveEntry(idx, 1)}
                    aria-label="Move chapter down"
                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedColorId((cur) =>
                        cur === chapterId ? null : chapterId
                      )
                    }
                    aria-label="Customize this chapter box colors"
                    title="Outer & Inner Box Color"
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer shrink-0 ${
                      isColorOpen || hasPerColor
                        ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm border-2 flex items-center justify-center"
                      style={{
                        borderColor: effectiveColors.outerColor || '#94A3B8',
                        backgroundColor: effectiveColors.innerColor || '#0B0F1A',
                      }}
                    >
                      {!hasPerColor && (
                        <Palette className="w-2.5 h-2.5 opacity-80" aria-hidden="true" />
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      isExtra
                        ? updateExtraChapter(chapterId, { enabled: !entry.extra.enabled })
                        : toggleBuiltInChapterHidden(chapterId)
                    }
                    aria-label={isVisible ? 'Hide chapter' : 'Show chapter'}
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer shrink-0 ${
                      isVisible
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : 'bg-white/5 border-white/15 text-slate-400'
                    }`}
                  >
                    {isVisible ? (
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>

                  {isExtra && (
                    <button
                      type="button"
                      onClick={() => removeExtraChapter(chapterId)}
                      aria-label="Delete added chapter"
                      className="w-7 h-7 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Extra chapter inline details */}
                {isExtra && (
                  <div className="grid grid-cols-[54px_1fr] sm:grid-cols-[54px_120px_1fr] gap-1.5 pl-6">
                    <input
                      type="text"
                      maxLength={8}
                      value={entry.extra.orderLabel}
                      onChange={(e) =>
                        updateExtraChapter(chapterId, {
                          orderLabel: e.target.value,
                        })
                      }
                      placeholder="No."
                      className="h-7 px-1.5 rounded-md bg-[rgba(66,66,66,0.6)] border border-white/10 text-[10.5px] font-mono-tabular text-amber-300 text-center"
                    />
                    <select
                      value={entry.extra.subjectId}
                      onChange={(e) =>
                        updateExtraChapter(chapterId, {
                          subjectId: e.target.value,
                        })
                      }
                      className="h-7 px-1.5 rounded-md bg-[rgba(66,66,66,0.6)] border border-white/10 text-[10.5px] text-white"
                    >
                      <option value="all">All Subjects</option>
                      {SUBJECT_META.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="url"
                      value={entry.extra.linkUrl}
                      onChange={(e) =>
                        updateExtraChapter(chapterId, {
                          linkUrl: e.target.value,
                        })
                      }
                      placeholder="Optional https:// PDF or Drive link"
                      className="col-span-2 sm:col-span-1 h-7 px-2 rounded-md bg-[rgba(66,66,66,0.6)] border border-white/10 text-[10.5px] text-white placeholder:text-slate-500"
                    />
                  </div>
                )}

                {/* Per-Chapter Outer / Inner / Text Box Color Drawer */}
                {isColorOpen && (
                  <div className="pl-6 pt-1 space-y-1.5 border-t border-white/5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-amber-300">
                        Is Chapter Box Ka Color (Outer &amp; Inner)
                      </span>
                      {hasPerColor && (
                        <button
                          type="button"
                          onClick={() =>
                            updatePerChapterColor(chapterId, {
                              outer: '',
                              inner: '',
                              text: '',
                            })
                          }
                          className="text-[10px] font-bold text-rose-300 hover:underline cursor-pointer"
                        >
                          Reset Box
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <RgbColorTrigger
                        compact
                        label="Outer"
                        subtitle={`Chapter Box · Border`}
                        value={perChapColors.outer || ''}
                        fallbackHex={effectiveColors.outerColor || '#3B82F6'}
                        resetValue=""
                        placeholder="Inherit"
                        onChange={(v) =>
                          updatePerChapterColor(chapterId, { outer: v })
                        }
                      />
                      <RgbColorTrigger
                        compact
                        label="Inner"
                        subtitle={`Chapter Box · Fill`}
                        value={perChapColors.inner || ''}
                        fallbackHex={effectiveColors.innerColor || '#0B1633'}
                        resetValue=""
                        placeholder="Inherit"
                        onChange={(v) =>
                          updatePerChapterColor(chapterId, { inner: v })
                        }
                      />
                      <RgbColorTrigger
                        compact
                        label="Text"
                        subtitle={`Chapter Box · Text`}
                        value={perChapColors.text || ''}
                        fallbackHex={effectiveColors.textColor || '#FFFFFF'}
                        resetValue=""
                        placeholder="Inherit"
                        onChange={(v) =>
                          updatePerChapterColor(chapterId, { text: v })
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
