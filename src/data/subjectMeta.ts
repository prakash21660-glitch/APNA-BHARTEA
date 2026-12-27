import { SubjectDomain, SubjectId } from '../types';

export interface SubjectMetaItem {
  id: SubjectId;
  name: string;
  domain: SubjectDomain;
  chapterCount: number;
}

export const SUBJECT_META: SubjectMetaItem[] = [
  { id: 'physics-11', name: 'PHYSICS 11th', domain: 'physics', chapterCount: 14 },
  { id: 'physics-12', name: 'PHYSICS 12th', domain: 'physics', chapterCount: 14 },
  { id: 'physical-chemistry', name: 'PHYSICAL CHEMISTRY', domain: 'chemistry', chapterCount: 12 },
  { id: 'inorganic-chemistry', name: 'INORGANIC CHEMISTRY', domain: 'chemistry', chapterCount: 10 },
  { id: 'organic-chemistry', name: 'ORGANIC CHEMISTRY', domain: 'chemistry', chapterCount: 11 },
  { id: 'maths-11', name: 'MATHS 11th', domain: 'mathematics', chapterCount: 14 },
  { id: 'maths-12', name: 'MATHS 12th', domain: 'mathematics', chapterCount: 13 },
];

export function getSubjectMetaById(id: SubjectId): SubjectMetaItem {
  return SUBJECT_META.find((s) => s.id === id) || SUBJECT_META[0];
}

export const DEFAULT_LIBRARY_HINDI_STORY_BOOK_IDS = [
  'story-hi-1',
  'story-hi-2',
  'story-hi-3',
] as const;
