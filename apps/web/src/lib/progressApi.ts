import { authFetch, BACKEND_URL, getAuthToken } from './authFetch';

export type ProgressActivityType = 'soru_cozumu' | 'konu_calismasi' | 'deneme' | 'tekrar';

export interface StudySessionItem {
  id: string;
  date: string;
  subject_name: string;
  topic_name: string;
  activity_type: ProgressActivityType;
  questions_solved: number;
  correct_count: number;
  wrong_count: number;
  blank_count: number;
  study_duration_min: number;
  xp_earned: number;
  note: string | null;
  created_at: string | null;
}

export interface ProgressFeedbackItem {
  id: string;
  author_name: string;
  author_role: string;
  date: string;
  kind: 'praise' | 'coaching' | 'goal_update';
  message: string;
  created_at: string | null;
}

export interface SubjectBreakdownItem {
  subject: string;
  questions: number;
  correct: number;
  wrong: number;
  duration_min: number;
  sessions: number;
  accuracy_pct: number;
}

export interface HistoryDayItem {
  date: string;
  questions_solved: number;
  correct_count: number;
  wrong_count: number;
  study_duration_min: number;
  xp_earned: number;
}

export interface RoadmapStepSummary {
  id: number | string;
  title: string;
  note: string;
  duration_min: number;
  completed: boolean;
}

export interface StudentProgressSnapshot {
  student: {
    id: string;
    full_name: string;
    student_number: string;
    branch_name: string;
    grade_level: number;
    streak_count: number;
    xp_total: number;
    current_level: number;
  };
  date: string;
  today: {
    questions_solved: number;
    correct_count: number;
    wrong_count: number;
    blank_count: number;
    net_score: number;
    accuracy_pct: number;
    study_duration_min: number;
    xp_earned: number;
    sessions_count: number;
  };
  goals: {
    daily_questions: number;
    daily_duration_min: number;
  };
  roadmap: {
    total: number;
    completed: number;
    steps: RoadmapStepSummary[];
  };
  sessions: StudySessionItem[];
  subject_breakdown: SubjectBreakdownItem[];
  history: HistoryDayItem[];
  feedbacks: ProgressFeedbackItem[];
  updated_at: string;
}

export interface StudentOverviewRow {
  id: string;
  full_name: string;
  student_number: string;
  branch_name: string;
  grade_level: number;
  streak_count: number;
  xp_total: number;
  questions_today: number;
  correct_today: number;
  wrong_today: number;
  accuracy_pct: number;
  duration_min_today: number;
  goal_questions: number;
  goal_pct: number;
  roadmap_done: number;
  roadmap_total: number;
  is_active_today: boolean;
  updated_at: string | null;
}

export interface BranchOverviewRow {
  branch_name: string;
  students_count: number;
  active_today: number;
  total_questions: number;
  avg_questions: number;
  total_duration_min: number;
}

export interface StudentsLiveOverview {
  date: string;
  stats: {
    total_students: number;
    active_today: number;
    inactive_today: number;
    total_questions_today: number;
    total_duration_min_today: number;
    avg_questions_active: number;
  };
  branches: BranchOverviewRow[];
  students: StudentOverviewRow[];
  updated_at: string;
}

export interface ProgressWsEvent {
  type:
    | 'connected'
    | 'session_added'
    | 'session_deleted'
    | 'goal_updated'
    | 'roadmap_updated'
    | 'feedback_added'
    | 'task_created'
    | 'task_deleted'
    | 'task_status_updated'
    | 'task_graded'
    | 'yks_exam_added'
    | 'yks_targets_updated';
  tenant_id?: string;
  student_id?: string;
  summary?: Record<string, unknown>;
  timestamp?: string;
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

export async function fetchMyProgress(targetDate?: string): Promise<StudentProgressSnapshot> {
  const q = targetDate ? `?target_date=${encodeURIComponent(targetDate)}` : '';
  const res = await authFetch(`/api/v1/progress/me${q}`);
  return parseJsonOrThrow<StudentProgressSnapshot>(res);
}

export async function createStudySession(payload: {
  date?: string;
  subject_name: string;
  topic_name: string;
  activity_type: ProgressActivityType;
  questions_solved: number;
  correct_count: number;
  wrong_count: number;
  study_duration_min: number;
  note?: string;
}): Promise<StudentProgressSnapshot> {
  const res = await authFetch('/api/v1/progress/me/sessions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<StudentProgressSnapshot>(res);
}

export async function deleteStudySession(sessionId: string): Promise<StudentProgressSnapshot> {
  const res = await authFetch(`/api/v1/progress/me/sessions/${sessionId}`, {
    method: 'DELETE',
  });
  return parseJsonOrThrow<StudentProgressSnapshot>(res);
}

export async function updateMyGoals(payload: {
  daily_questions: number;
  daily_duration_min: number;
}): Promise<StudentProgressSnapshot> {
  const res = await authFetch('/api/v1/progress/me/goals', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<StudentProgressSnapshot>(res);
}

export async function fetchStudentProgress(
  studentId: string,
  targetDate?: string,
): Promise<StudentProgressSnapshot> {
  const q = targetDate ? `?target_date=${encodeURIComponent(targetDate)}` : '';
  const res = await authFetch(`/api/v1/progress/students/${studentId}${q}`);
  return parseJsonOrThrow<StudentProgressSnapshot>(res);
}

export async function postStudentFeedback(
  studentId: string,
  payload: { kind: 'praise' | 'coaching' | 'goal_update'; message: string; date?: string },
): Promise<StudentProgressSnapshot> {
  const res = await authFetch(`/api/v1/progress/students/${studentId}/feedback`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<StudentProgressSnapshot>(res);
}

export async function updateStudentGoalsByStaff(
  studentId: string,
  payload: { daily_questions: number; daily_duration_min: number },
): Promise<StudentProgressSnapshot> {
  const res = await authFetch(`/api/v1/progress/students/${studentId}/goals`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<StudentProgressSnapshot>(res);
}

export async function fetchTeacherLiveOverview(targetDate?: string): Promise<StudentsLiveOverview> {
  const q = targetDate ? `?target_date=${encodeURIComponent(targetDate)}` : '';
  const res = await authFetch(`/api/v1/progress/teacher/overview${q}`);
  return parseJsonOrThrow<StudentsLiveOverview>(res);
}

export async function fetchParentLiveChildren(targetDate?: string): Promise<StudentsLiveOverview> {
  const q = targetDate ? `?target_date=${encodeURIComponent(targetDate)}` : '';
  const res = await authFetch(`/api/v1/progress/parent/children${q}`);
  return parseJsonOrThrow<StudentsLiveOverview>(res);
}

export async function fetchAdminLiveOverview(targetDate?: string): Promise<StudentsLiveOverview> {
  const q = targetDate ? `?target_date=${encodeURIComponent(targetDate)}` : '';
  const res = await authFetch(`/api/v1/progress/admin/overview${q}`);
  return parseJsonOrThrow<StudentsLiveOverview>(res);
}

/**
 * Gerçek zamanlı WebSocket bağlantısı.
 * Bağlantı koptuğunda otomatik artan gecikmeyle yeniden bağlanır.
 */
export function connectProgressSocket(opts: {
  scope: 'student' | 'overview';
  studentId?: string;
  onEvent: (event: ProgressWsEvent) => void;
  onStatus?: (status: 'connecting' | 'live' | 'offline') => void;
}): () => void {
  if (typeof window === 'undefined') return () => {};
  const token = getAuthToken();
  if (!token) {
    opts.onStatus?.('offline');
    return () => {};
  }

  let closedByClient = false;
  let ws: WebSocket | null = null;
  let pingTimer: number | null = null;
  let retryTimer: number | null = null;
  let retryDelay = 1000;

  const wsBase = BACKEND_URL.replace(/^http/i, 'ws');
  const params = new URLSearchParams({ token, scope: opts.scope });
  if (opts.studentId) params.set('student_id', opts.studentId);
  try {
    const activeSchool = localStorage.getItem('oltvia_active_school_code');
    if (activeSchool) params.set('school_code', activeSchool);
  } catch {
    // ignore storage errors
  }
  const url = `${wsBase}/api/v1/progress/ws?${params.toString()}`;

  const connect = () => {
    if (closedByClient) return;
    opts.onStatus?.('connecting');
    try {
      ws = new WebSocket(url);
    } catch {
      opts.onStatus?.('offline');
      return;
    }

    ws.onopen = () => {
      retryDelay = 1000;
      opts.onStatus?.('live');
      pingTimer = window.setInterval(() => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send('ping');
        }
      }, 25000);
    };

    ws.onmessage = (ev) => {
      if (ev.data === 'pong') return;
      try {
        const parsed = JSON.parse(ev.data) as ProgressWsEvent;
        opts.onEvent(parsed);
      } catch {
        // ignore non-JSON frames
      }
    };

    ws.onclose = () => {
      if (pingTimer !== null) {
        clearInterval(pingTimer);
        pingTimer = null;
      }
      if (closedByClient) return;
      opts.onStatus?.('offline');
      retryTimer = window.setTimeout(() => {
        retryDelay = Math.min(8000, retryDelay * 2);
        connect();
      }, retryDelay);
    };

    ws.onerror = () => {
      ws?.close();
    };
  };

  connect();

  return () => {
    closedByClient = true;
    if (pingTimer !== null) clearInterval(pingTimer);
    if (retryTimer !== null) clearTimeout(retryTimer);
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      ws.close();
    }
  };
}
