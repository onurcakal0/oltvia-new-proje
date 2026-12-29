import { authFetch } from './authFetch';

export type MasteryLevel = 'strong' | 'developing' | 'moderate' | 'critical';

export interface SubjectMasteryItem {
  id: string;
  exam_kind: 'TYT' | 'AYT';
  subject: string;
  mastery_pct: number;
  level: MasteryLevel;
  level_label: string;
  latest_net: number;
  max_questions: number;
  avg_net: number;
  class_avg_net: number | null;
  delta: number | null;
  practice_questions_30d: number;
  practice_duration_30d: number;
}

export interface TopicMasteryItem {
  id: string;
  subject: string;
  topic: string;
  mastery_pct: number;
  level: MasteryLevel;
  level_label: string;
  wrong_total: number;
  blank_total: number;
  exam_count: number;
  source: 'deneme' | 'calisma';
  potential_net_gain: number;
}

export interface AiRecommendationItem {
  id: string;
  priority: 'critical' | 'high' | 'medium' | 'positive';
  badge: string;
  title: string;
  rationale: string;
  impact: string;
  action_kind: 'assistant' | 'tab';
  action_label: string;
  action_tab?: string;
  topic?: string;
  subject?: string;
}

export interface StudentDetailedReport {
  student: {
    id: string;
    full_name: string;
    student_number: string;
    branch_name: string;
    grade_level: number;
    target_major: string;
    streak_count: number;
  };
  overview: {
    overall_index: number;
    breakdown: {
      exam_mastery: number;
      consistency: number;
      homework_rate: number;
      trend_score: number;
    };
    level_counts: {
      strong: number;
      developing: number;
      moderate: number;
      critical: number;
    };
    questions_30d: number;
    duration_30d: number;
    active_days_14d: number;
    school_exam_avg: number | null;
    tyt_last: number | null;
    tyt_target: number;
    ayt_last: number | null;
    ayt_target: number;
    homework_completion_rate: number;
  };
  subject_mastery: SubjectMasteryItem[];
  topic_mastery: TopicMasteryItem[];
  ai_recommendations: AiRecommendationItem[];
  updated_at: string;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail =
      typeof body?.detail === 'string'
        ? body.detail
        : `Sunucu hatası (${res.status})`;
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

export async function fetchMyDetailedReport(): Promise<StudentDetailedReport> {
  const res = await authFetch('/api/v1/reports/me');
  return parseJsonOrThrow<StudentDetailedReport>(res);
}

export async function fetchStudentDetailedReport(studentId: string): Promise<StudentDetailedReport> {
  const res = await authFetch(`/api/v1/reports/students/${studentId}`);
  return parseJsonOrThrow<StudentDetailedReport>(res);
}
