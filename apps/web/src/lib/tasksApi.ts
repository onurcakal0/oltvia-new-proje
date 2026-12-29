import { authFetch } from './authFetch';

export type TaskType = 'odev' | 'gorev' | 'proje' | 'tekrar_testi';
export type TaskPriority = 'low' | 'normal' | 'high' | 'critical';
export type TaskStatus = 'pending' | 'in_progress' | 'submitted' | 'graded' | 'revision';

export interface StudentTaskItem {
  task_id: string;
  submission_id: string;
  task_type: TaskType;
  subject_name: string;
  title: string;
  description: string;
  priority: TaskPriority;
  estimated_min: number;
  due_date: string;
  teacher_name: string;
  target_scope: 'branch' | 'student';
  branch_name: string;
  status: TaskStatus;
  is_overdue: boolean;
  student_note: string | null;
  submitted_at: string | null;
  score: number | null;
  teacher_feedback: string | null;
  graded_at: string | null;
  created_at: string | null;
}

export interface StudentTasksSnapshot {
  student: {
    id: string;
    full_name: string;
    student_number: string;
    branch_name: string;
  };
  stats: {
    total: number;
    pending: number;
    in_progress: number;
    completed: number;
    overdue: number;
    completion_rate: number;
    avg_score: number | null;
  };
  tasks: StudentTaskItem[];
  updated_at: string;
}

export interface TeacherTaskSubmissionRow {
  submission_id: string;
  student_id: string;
  student_name: string;
  student_number: string;
  branch_name: string;
  status: TaskStatus;
  is_overdue: boolean;
  student_note: string | null;
  submitted_at: string | null;
  score: number | null;
  teacher_feedback: string | null;
  graded_at: string | null;
}

export interface TeacherTaskItem {
  id: string;
  task_type: TaskType;
  subject_name: string;
  title: string;
  description: string;
  priority: TaskPriority;
  estimated_min: number;
  due_date: string;
  target_scope: 'branch' | 'student';
  branch_name: string;
  target_student_id: string | null;
  total_assigned: number;
  submitted_count: number;
  graded_count: number;
  overdue_count: number;
  submissions: TeacherTaskSubmissionRow[];
  created_at: string | null;
}

export interface TeacherTasksOverview {
  stats: {
    total_tasks: number;
    total_assigned: number;
    submitted_count: number;
    graded_count: number;
    overdue_count: number;
    submission_rate: number;
  };
  branches: Array<{ id: string; name: string; grade_level: number }>;
  students: Array<{
    id: string;
    full_name: string;
    student_number: string;
    branch_id: string;
    branch_name: string;
  }>;
  tasks: TeacherTaskItem[];
  updated_at: string;
}

export interface AdminTasksOverview {
  stats: {
    total_tasks: number;
    total_assigned: number;
    submitted_count: number;
    graded_count: number;
    overdue_count: number;
    submission_rate: number;
  };
  tasks: Array<{
    id: string;
    title: string;
    subject_name: string;
    task_type: TaskType;
    priority: TaskPriority;
    teacher_name: string;
    target_scope: 'branch' | 'student';
    branch_name: string;
    due_date: string;
    total_assigned: number;
    submitted_count: number;
    graded_count: number;
    overdue_count: number;
    completion_rate: number;
  }>;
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

export async function fetchMyTasks(): Promise<StudentTasksSnapshot> {
  const res = await authFetch('/api/v1/tasks/me');
  return parseJsonOrThrow<StudentTasksSnapshot>(res);
}

export async function updateMyTaskStatus(
  taskId: string,
  payload: { status: 'pending' | 'in_progress' | 'submitted'; student_note?: string },
): Promise<StudentTasksSnapshot> {
  const res = await authFetch(`/api/v1/tasks/me/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<StudentTasksSnapshot>(res);
}

export async function fetchStudentTasks(studentId: string): Promise<StudentTasksSnapshot> {
  const res = await authFetch(`/api/v1/tasks/students/${studentId}`);
  return parseJsonOrThrow<StudentTasksSnapshot>(res);
}

export async function fetchTeacherTasks(): Promise<TeacherTasksOverview> {
  const res = await authFetch('/api/v1/tasks/teacher/list');
  return parseJsonOrThrow<TeacherTasksOverview>(res);
}

export async function createTeacherTask(payload: {
  target_scope: 'branch' | 'student';
  branch_id?: string;
  target_student_id?: string;
  task_type: TaskType;
  subject_name: string;
  title: string;
  description: string;
  priority: TaskPriority;
  estimated_min: number;
  due_date: string;
}): Promise<TeacherTasksOverview> {
  const res = await authFetch('/api/v1/tasks/teacher', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<TeacherTasksOverview>(res);
}

export async function deleteTeacherTask(taskId: string): Promise<TeacherTasksOverview> {
  const res = await authFetch(`/api/v1/tasks/teacher/${taskId}`, {
    method: 'DELETE',
  });
  return parseJsonOrThrow<TeacherTasksOverview>(res);
}

export async function gradeStudentTask(
  taskId: string,
  studentId: string,
  payload: { status: 'graded' | 'revision'; score?: number; teacher_feedback?: string },
): Promise<TeacherTasksOverview> {
  const res = await authFetch(`/api/v1/tasks/teacher/${taskId}/grade/${studentId}`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<TeacherTasksOverview>(res);
}

export async function fetchAdminTasks(): Promise<AdminTasksOverview> {
  const res = await authFetch('/api/v1/tasks/admin/overview');
  return parseJsonOrThrow<AdminTasksOverview>(res);
}
