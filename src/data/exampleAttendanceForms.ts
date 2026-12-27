export interface ExampleFormField {
  id: string;
  label: string;
  required?: boolean;
  type: 'short' | 'paragraph' | 'radio';
  placeholder?: string;
  options?: string[];
}

export interface ExampleGoogleFormSchema {
  id: string;
  accentBarClass: string;
  title: string;
  description: string;
  exampleShareUrl: string;
  fields: ExampleFormField[];
}

export interface ExampleFormSubmission {
  id: string;
  formId: string;
  track: string;
  answers: Record<string, string>;
  submittedAt: string;
}

const SUBMISSIONS_STORAGE_KEY = 'bhartea_example_form_responses_v1';

export const EXAMPLE_FORMS_BY_ID: Record<string, ExampleGoogleFormSchema> = {
  'daily-attendance': {
    id: 'daily-attendance',
    accentBarClass: 'bg-emerald-500',
    title: '21-Day Daily Attendance Challenge Form',
    description:
      'Mark your daily class presence, self-study slot, and subject target for the 21-day IIT JEE consistency challenge.',
    exampleShareUrl: 'bhartea://forms/daily-attendance-challenge',
    fields: [
      {
        id: 'studentName',
        label: 'Student Name',
        required: true,
        type: 'short',
        placeholder: 'Your full name',
      },
      {
        id: 'slot',
        label: 'Today’s Attendance Slot',
        required: true,
        type: 'radio',
        options: [
          'Morning Live / Lecture Slot',
          'Afternoon Revision Slot',
          'Evening Question Practice Slot',
          'Full Day Completed',
        ],
      },
      {
        id: 'subjectFocus',
        label: 'Main Subject Covered Today',
        required: true,
        type: 'radio',
        options: [
          'Physics + Chemistry',
          'Physics + Mathematics',
          'Chemistry + Mathematics',
          'All 3 Subjects (PCM)',
        ],
      },
      {
        id: 'dailyGoal',
        label: 'Today’s Completed Topic / Target Note',
        type: 'paragraph',
        placeholder: 'Write topics completed today...',
      },
    ],
  },
  'study-hours': {
    id: 'study-hours',
    accentBarClass: 'bg-amber-500',
    title: '10-Hour Deep Study & Question Challenge Form',
    description:
      'Record your total focused self-study hours and daily numerical/PYQ count to track rank consistency.',
    exampleShareUrl: 'bhartea://forms/deep-study-challenge',
    fields: [
      {
        id: 'studentName',
        label: 'Student Name',
        required: true,
        type: 'short',
        placeholder: 'Your full name',
      },
      {
        id: 'hours',
        label: 'Total Self-Study Hours Today',
        required: true,
        type: 'radio',
        options: [
          '4 – 6 Hours',
          '6 – 8 Hours',
          '8 – 10 Hours',
          '10+ Hours (Challenge Hit)',
        ],
      },
      {
        id: 'questionCount',
        label: 'Questions / PYQs Solved Today',
        required: true,
        type: 'short',
        placeholder: 'e.g., 55 Numericals + 20 PYQs',
      },
      {
        id: 'focusNote',
        label: 'Study Quality / Focus Reflection',
        type: 'paragraph',
        placeholder: 'Any distraction or key win today...',
      },
    ],
  },
  'chapter-doubt': {
    id: 'chapter-doubt',
    accentBarClass: 'bg-sky-500',
    title: 'Zero-Doubt Concept Challenge Form',
    description:
      'Submit any unclear concept, formula trap, or chapter question so no doubt stays pending before tests.',
    exampleShareUrl: 'bhartea://forms/zero-doubt-challenge',
    fields: [
      {
        id: 'studentName',
        label: 'Student Name',
        required: true,
        type: 'short',
        placeholder: 'Your full name',
      },
      {
        id: 'subject',
        label: 'Subject',
        required: true,
        type: 'radio',
        options: [
          'Physics',
          'Physical Chemistry',
          'Inorganic Chemistry',
          'Organic Chemistry',
          'Mathematics',
        ],
      },
      {
        id: 'chapterTopic',
        label: 'Chapter & Specific Topic',
        required: true,
        type: 'short',
        placeholder: 'e.g., Rotational Motion · Rolling Without Slipping',
      },
      {
        id: 'doubtText',
        label: 'Describe Your Doubt',
        required: true,
        type: 'paragraph',
        placeholder: 'Write the exact question or concept step...',
      },
    ],
  },
  'mock-score': {
    id: 'mock-score',
    accentBarClass: 'bg-violet-500',
    title: '300-Mark Ranker Mock Test Challenge Form',
    description:
      'Log your mock test marks out of 300 and pinpoint where marks dropped so your next test beats this score.',
    exampleShareUrl: 'bhartea://forms/ranker-mock-challenge',
    fields: [
      {
        id: 'studentName',
        label: 'Student Name',
        required: true,
        type: 'short',
        placeholder: 'Your full name',
      },
      {
        id: 'testScore',
        label: 'Test Name & Total Marks (Out of 300)',
        required: true,
        type: 'short',
        placeholder: 'e.g., Sunday Full Mock · 198 / 300',
      },
      {
        id: 'errorType',
        label: 'Primary Reason For Lost Marks',
        required: true,
        type: 'radio',
        options: [
          'Silly / Calculation Mistake',
          'Concept Gap',
          'Time Management Pressure',
          'Formula / Exception Forgotten',
        ],
      },
      {
        id: 'weakChapters',
        label: 'Weak Chapters To Revise Before Next Test',
        type: 'paragraph',
        placeholder: 'List 2–3 weak chapters from this paper...',
      },
    ],
  },
  'backlog-recovery': {
    id: 'backlog-recovery',
    accentBarClass: 'bg-rose-500',
    title: '7-Day Backlog Finisher Challenge Form',
    description:
      'Track pending chapters cleared this week without disturbing your ongoing live classes.',
    exampleShareUrl: 'bhartea://forms/backlog-finisher-challenge',
    fields: [
      {
        id: 'studentName',
        label: 'Student Name',
        required: true,
        type: 'short',
        placeholder: 'Your full name',
      },
      {
        id: 'backlogChapter',
        label: 'Backlog Chapter Name',
        required: true,
        type: 'short',
        placeholder: 'e.g., Ionic Equilibrium / Parabola',
      },
      {
        id: 'status',
        label: 'Backlog Completion Status',
        required: true,
        type: 'radio',
        options: [
          '25% Covered Today',
          '50% Covered (Halfway Done)',
          '75% Covered (Revision Left)',
          '100% Backlog Cleared!',
        ],
      },
      {
        id: 'nextPlan',
        label: 'Next Backlog Target & Extra Daily Slot',
        type: 'paragraph',
        placeholder: 'When will you finish the remaining part?',
      },
    ],
  },
  'motivation-support': {
    id: 'motivation-support',
    accentBarClass: 'bg-teal-500',
    title: 'Distraction-Free Mindset Challenge Form',
    description:
      'Daily mental energy and focus check-in to stay calm, positive, and locked onto your IIT JEE goal.',
    exampleShareUrl: 'bhartea://forms/mindset-focus-challenge',
    fields: [
      {
        id: 'studentName',
        label: 'Student Name',
        required: true,
        type: 'short',
        placeholder: 'Your full name',
      },
      {
        id: 'mindsetLevel',
        label: 'Current Focus & Confidence Level',
        required: true,
        type: 'radio',
        options: [
          'High Focus & Positive Energy',
          'Steady & Calm Routine',
          'Slightly Distracted Today',
          'Feeling Exam Stress / Low Confidence',
        ],
      },
      {
        id: 'distraction',
        label: 'Biggest Distraction Avoided / Faced',
        type: 'short',
        placeholder: 'e.g., Mobile shorts / Late sleep',
      },
      {
        id: 'mentorNote',
        label: 'Self Reflection / Message',
        type: 'paragraph',
        placeholder: 'Write one promise for tomorrow...',
      },
    ],
  },
};

export function loadExampleFormSubmissions(): ExampleFormSubmission[] {
  try {
    const raw = window.localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveExampleFormSubmission(
  submission: ExampleFormSubmission
): ExampleFormSubmission[] {
  const existing = loadExampleFormSubmissions();
  const next = [submission, ...existing].slice(0, 60);
  try {
    window.localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
