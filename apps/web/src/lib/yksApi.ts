import { authFetch } from './authFetch';

export interface YksTrialSection {
  section_code: string;
  section_name: string;
  total_questions: number;
  correct: number;
  wrong: number;
  blank: number;
  net: number;
  class_avg_net: number | null;
}

export interface YksTrialItem {
  result_id: string;
  exam_id: string;
  exam_type: 'TYT' | 'AYT';
  name: string;
  publisher: string;
  exam_date: string;
  total_net: number;
  score: number | null;
  rank_class: number | null;
  rank_class_total: number | null;
  rank_school: number | null;
  rank_school_total: number | null;
  rank_country: number | null;
  rank_country_total: number | null;
  sections: YksTrialSection[];
}

export interface YksSectionAnalytics {
  section_code: string;
  section_name: string;
  total_questions: number;
  latest_net: number;
  avg_net: number;
  delta: number | null;
  class_avg_net: number | null;
  latest_correct: number;
  latest_wrong: number;
  latest_blank: number;
  pct: number;
}

export interface YksWeakTopic {
  subject: string;
  topic: string;
  wrong_total: number;
  blank_total: number;
  lost_total: number;
  exam_count: number;
}

export interface YksSeriesSummary {
  last: number | null;
  prev: number | null;
  delta: number | null;
  avg: number | null;
  best: number | null;
  gap: number;
  progress_pct: number;
}

export interface StudentYksAnalytics {
  student: {
    id: string;
    full_name: string;
    student_number: string;
    branch_name: string;
    grade_level: number;
  };
  targets: {
    target_major: string;
    tyt_target: number;
    ayt_target: number;
  };
  summary: {
    tyt: YksSeriesSummary;
    ayt: YksSeriesSummary;
    total_trials: number;
    estimated_tyt_score: number;
    estimated_ayt_score: number;
    estimated_rank: number;
  };
  tyt_series: YksTrialItem[];
  ayt_series: YksTrialItem[];
  sections: {
    tyt: YksSectionAnalytics[];
    ayt: YksSectionAnalytics[];
  };
  weak_topics: YksWeakTopic[];
  updated_at: string;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail =
      typeof body?.detail === 'string'
        ? body.detail
        : Array.isArray(body?.detail) && body.detail[0]?.msg
        ? String(body.detail[0].msg)
        : `Sunucu hatası (${res.status})`;
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

export async function fetchMyYksAnalytics(): Promise<StudentYksAnalytics> {
  const res = await authFetch('/api/v1/yks/me');
  return parseJsonOrThrow<StudentYksAnalytics>(res);
}

export async function fetchStudentYksAnalytics(studentId: string): Promise<StudentYksAnalytics> {
  const res = await authFetch(`/api/v1/yks/students/${studentId}`);
  return parseJsonOrThrow<StudentYksAnalytics>(res);
}

export async function updateMyYksTargets(payload: {
  target_major?: string;
  tyt_target: number;
  ayt_target: number;
}): Promise<StudentYksAnalytics> {
  const res = await authFetch('/api/v1/yks/me/targets', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<StudentYksAnalytics>(res);
}

export async function updateStudentYksTargets(
  studentId: string,
  payload: { target_major?: string; tyt_target: number; ayt_target: number },
): Promise<StudentYksAnalytics> {
  const res = await authFetch(`/api/v1/yks/students/${studentId}/targets`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<StudentYksAnalytics>(res);
}

export async function addMyYksTrial(payload: {
  exam_type: 'TYT' | 'AYT';
  name: string;
  publisher?: string;
  exam_date?: string;
  sections: Array<{ section_code: string; correct_count: number; wrong_count: number }>;
}): Promise<StudentYksAnalytics> {
  const res = await authFetch('/api/v1/yks/me/trials', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<StudentYksAnalytics>(res);
}

export async function addStudentYksTrial(
  studentId: string,
  payload: {
    exam_type: 'TYT' | 'AYT';
    name: string;
    publisher?: string;
    exam_date?: string;
    sections: Array<{ section_code: string; correct_count: number; wrong_count: number }>;
  },
): Promise<StudentYksAnalytics> {
  const res = await authFetch(`/api/v1/yks/students/${studentId}/trials`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<StudentYksAnalytics>(res);
}
