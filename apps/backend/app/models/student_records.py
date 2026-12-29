"""
OLTVIA — Öğrenci Akademik, İlerleme ve Hassas PDR Kayıtları Modelleri.

* StudentDailyProgress: Günlük soru, doğru/yanlış, çalışma süresi ve XP.
* StudentPersonalSchedule: Öğrencinin haftalık kişisel çalışma planı.
* StudentGoal: Bireysel hedefler (Net hedefi, günlük soru hedefi).
* StudentProfileProgress: Ders bazlı ustalık (Mastery) yüzdesi.
* StudentPDRRecord: Hassas Rehberlik & Psikolojik Danışmanlık kayıtları.
  (AES-256-GCM / AAD ile şifrelenmiş alanlar).
"""

from __future__ import annotations

import uuid
from datetime import date, datetime, time
from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Index, Integer, String, Text, Time, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TenantScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin


class StudentDailyProgress(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Öğrencinin günlük çalışma performansı."""

    __tablename__ = "student_daily_progress"
    __table_args__ = (
        UniqueConstraint("tenant_id", "student_user_id", "date", name="uq_student_progress_tenant_user_date"),
        Index("ix_student_progress_user_date", "student_user_id", "date"),
    )

    student_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    questions_solved: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    correct_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    wrong_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    study_duration_min: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    xp_earned: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class StudentPersonalSchedule(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Öğrencinin haftalık bireysel ders çalışma çizelgesi."""

    __tablename__ = "student_personal_schedules"
    __table_args__ = (
        Index("ix_personal_schedules_user_day", "student_user_id", "day_of_week"),
    )

    student_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    day_of_week: Mapped[int] = mapped_column(Integer, nullable=False)  # 1: Pazartesi ... 7: Pazar
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    end_time: Mapped[time] = mapped_column(Time, nullable=False)
    subject_name: Mapped[str] = mapped_column(String(100), nullable=False)
    topic_name: Mapped[str] = mapped_column(String(200), nullable=False)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)


class StudentGoal(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Öğrencinin belirlediği kişisel hedefler."""

    __tablename__ = "student_goals"

    student_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # goal_type: 'daily_questions', 'study_hours', 'tyt_net', 'ayt_net'
    goal_type: Mapped[str] = mapped_column(String(50), nullable=False)
    target_value: Mapped[float] = mapped_column(Float, nullable=False)
    current_value: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="active", nullable=False)  # active, completed, expired


class StudentProfileProgress(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Öğrencinin ders bazındaki ustalık ve tamamlama grafiği."""

    __tablename__ = "student_profile_progress"
    __table_args__ = (
        UniqueConstraint("tenant_id", "student_user_id", "subject_id", name="uq_student_progress_tenant_user_subject"),
    )

    student_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("subjects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    mastery_percentage: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    last_evaluated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class StudentPDRRecord(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """
    Öğrenci PDR (Psikolojik Danışmanlık ve Rehberlik) görüşme kayıtları.
    UYARI: 'encrypted_notes' ve 'encrypted_action_plan' alanları veritabanında
    ASLA düz metin olarak tutulamaz! AES-256-GCM / AAD ile şifrelenir.
    """

    __tablename__ = "student_pdr_records"
    __table_args__ = (
        Index("ix_pdr_records_student", "tenant_id", "student_user_id"),
    )

    student_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    counselor_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    session_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    
    # Şifreli Metinler (enc:<key_id>:<nonce+ct+tag>)
    encrypted_notes: Mapped[str] = mapped_column(Text, nullable=False)
    encrypted_action_plan: Mapped[str | None] = mapped_column(Text, nullable=True)
    tags: Mapped[str | None] = mapped_column(String(255), nullable=True)  # Örn: 'motivasyon, sınav kaygısı'


class StudentStudySession(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Öğrencinin ders ve konu bazlı tekil çalışma oturumu kaydı."""

    __tablename__ = "student_study_sessions"
    __table_args__ = (
        Index("ix_study_sessions_tenant_student_date", "tenant_id", "student_user_id", "date"),
    )

    student_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    subject_name: Mapped[str] = mapped_column(String(100), nullable=False)
    topic_name: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    # activity_type: 'soru_cozumu' | 'konu_calismasi' | 'deneme' | 'tekrar'
    activity_type: Mapped[str] = mapped_column(String(32), default="soru_cozumu", nullable=False)
    questions_solved: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    correct_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    wrong_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    blank_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    study_duration_min: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    xp_earned: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)


class StudentProgressFeedback(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Öğretmen veya okul idaresinin öğrencinin günlük ilerlemesine bıraktığı koçluk/onay notu."""

    __tablename__ = "student_progress_feedbacks"
    __table_args__ = (
        Index("ix_progress_feedback_tenant_student_date", "tenant_id", "student_user_id", "date"),
    )

    student_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    author_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    author_role: Mapped[str] = mapped_column(String(32), nullable=False)  # 'teacher' | 'school_admin'
    author_name: Mapped[str] = mapped_column(String(150), nullable=False)
    date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    # kind: 'praise' | 'coaching' | 'goal_update'
    kind: Mapped[str] = mapped_column(String(32), default="coaching", nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
