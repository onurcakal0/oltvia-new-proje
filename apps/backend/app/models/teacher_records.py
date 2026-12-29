"""
OLTVIA — Öğretmen Akademik Takip, Ödev, Nöbet ve Duyuru Modelleri.

* TeacherCurriculumTracking: Şube bazlı müfredat/kazanım işleme durumu.
* BranchSchedule: Şube haftalık ders programı tablosu.
* TeacherDuty: Öğretmen nöbet çizelgesi.
* Homework & HomeworkSubmission: Ödev ve öğrenci teslim kayıtları.
* ParentMeetingAnalysis: Veli toplantısı notları ve analizi (Şifreli).
* Announcement & AnnouncementRead: Kurum içi rol bazlı duyurular ve okundu takibi.
"""

from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Any
from sqlalchemy import Date, DateTime, Float, ForeignKey, Index, Integer, JSON, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TenantScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin


class TeacherCurriculumTracking(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Öğretmenin şubede hangi kazanımı işlediğini takip eden model."""

    __tablename__ = "teacher_curriculum_trackings"
    __table_args__ = (
        UniqueConstraint("tenant_id", "branch_id", "outcome_id", name="uq_curriculum_tracking_branch_outcome"),
    )

    teacher_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    branch_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("branches.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    outcome_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("learning_outcomes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="taught", nullable=False)  # planned, taught, reinforced


class BranchSchedule(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Şubenin haftalık ders programı (Örn: Pazartesi 1. Saat Matematik)."""

    __tablename__ = "branch_schedules"
    __table_args__ = (
        UniqueConstraint("tenant_id", "branch_id", "day_of_week", "slot_number", name="uq_branch_schedules_slot"),
    )

    branch_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("branches.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    day_of_week: Mapped[int] = mapped_column(Integer, nullable=False)  # 1..7 (1: Pazartesi .. 7: Pazar)
    slot_number: Mapped[int] = mapped_column(Integer, nullable=False)  # 1..9
    subject_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("subjects.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    teacher_user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    custom_subject_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    custom_teacher_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    classroom: Mapped[str | None] = mapped_column(String(50), nullable=True, default="Derslik 12-A")
    lesson_type: Mapped[str | None] = mapped_column(String(50), nullable=True, default="lecture")  # lecture, study, exam, lab
    color: Mapped[str | None] = mapped_column(String(30), nullable=True)
    notes: Mapped[str | None] = mapped_column(String(255), nullable=True)


class TeacherDuty(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Öğretmen nöbet çizelgesi."""

    __tablename__ = "teacher_duties"

    teacher_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    duty_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    duty_location: Mapped[str] = mapped_column(String(100), nullable=False)  # Örn: 'Bahçe', '1. Kat'


class Homework(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Ödev tanımları."""

    __tablename__ = "homeworks"

    teacher_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    branch_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("branches.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("subjects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    due_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class HomeworkSubmission(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Öğrencinin ödev teslimi."""

    __tablename__ = "homework_submissions"
    __table_args__ = (
        UniqueConstraint("tenant_id", "homework_id", "student_user_id", name="uq_hw_submission_tenant_hw_student"),
    )

    homework_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("homeworks.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    submission_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    file_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    submitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    score: Mapped[float | None] = mapped_column(Float, nullable=True)
    teacher_feedback: Mapped[str | None] = mapped_column(Text, nullable=True)


class TaskAssignment(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """
    Birleşik ödev & görev tanımı.
    Öğretmen tüm bir şubeye (`target_scope='branch'`) veya tekil bir öğrenciye
    (`target_scope='student'`) ödev, görev, proje veya tekrar testi atayabilir.
    """

    __tablename__ = "task_assignments"
    __table_args__ = (
        Index("ix_task_assignments_tenant_due", "tenant_id", "due_date"),
        Index("ix_task_assignments_teacher", "tenant_id", "teacher_user_id"),
    )

    teacher_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    teacher_name: Mapped[str] = mapped_column(String(150), nullable=False)
    # target_scope: 'branch' | 'student'
    target_scope: Mapped[str] = mapped_column(String(20), default="branch", nullable=False)
    branch_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("branches.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    branch_name: Mapped[str] = mapped_column(String(80), default="", nullable=False)
    target_student_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    # task_type: 'odev' | 'gorev' | 'proje' | 'tekrar_testi'
    task_type: Mapped[str] = mapped_column(String(32), default="odev", nullable=False)
    subject_name: Mapped[str] = mapped_column(String(100), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    # priority: 'low' | 'normal' | 'high' | 'critical'
    priority: Mapped[str] = mapped_column(String(20), default="normal", nullable=False)
    estimated_min: Mapped[int] = mapped_column(Integer, default=45, nullable=False)
    due_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)


class TaskSubmission(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Her öğrenci için ödev/görev durum, teslim ve öğretmen değerlendirme kaydı."""

    __tablename__ = "task_submissions"
    __table_args__ = (
        UniqueConstraint("tenant_id", "task_id", "student_user_id", name="uq_task_sub_tenant_task_student"),
        Index("ix_task_sub_student", "tenant_id", "student_user_id"),
    )

    task_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("task_assignments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # status: 'pending' | 'in_progress' | 'submitted' | 'graded' | 'revision'
    status: Mapped[str] = mapped_column(String(24), default="pending", nullable=False)
    student_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    score: Mapped[float | None] = mapped_column(Float, nullable=True)
    teacher_feedback: Mapped[str | None] = mapped_column(Text, nullable=True)
    graded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class ParentMeetingAnalysis(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Veli görüşmesi analiz ve şifreli notları."""

    __tablename__ = "parent_meeting_analyses"

    teacher_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    meeting_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    encrypted_notes: Mapped[str] = mapped_column(Text, nullable=False)
    sentiment_summary: Mapped[str | None] = mapped_column(String(100), nullable=True)


class Announcement(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Kurum içi rol bazlı duyurular."""

    __tablename__ = "announcements"

    author_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # Hedef kitle: ['student', 'teacher', 'parent']
    target_roles: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    published_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class AnnouncementRead(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Duyuru okundu kaydı."""

    __tablename__ = "announcement_reads"
    __table_args__ = (
        UniqueConstraint("tenant_id", "announcement_id", "user_id", name="uq_announcement_reads_tenant_anno_user"),
    )

    announcement_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("announcements.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    read_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
