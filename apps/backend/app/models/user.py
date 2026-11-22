"""
OLTVIA — Kullanıcı ve Rol Profilleri Veri Modelleri.

* User: Tüm rolleri barındıran ana kullanıcı modeli (SuperAdmin hariç tenant_id zorunludur).
* StudentProfile: Öğrenciye özel veriler (numara, sınıf, XP, streak, auto_save_state).
* TeacherProfile: Öğretmen branşı ve UI durumu.
* ParentProfile: Veli profili ve öğrenci eşleşmeleri.
* ParentStudentLink: Veli-Öğrenci çoktan-çoğa ilişki haritası (Tenant izole).
"""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING, Any

from sqlalchemy import Boolean, ForeignKey, Index, Integer, JSON, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, SoftDeleteMixin, TenantScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.tenant import Tenant
    from app.models.branch import Branch


class User(Base, UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin):
    """Sistemdeki tüm aktörlerin (Yönetici, Öğretmen, Öğrenci, Veli) ana kullanıcı kaydı."""

    __tablename__ = "users"
    __table_args__ = (
        UniqueConstraint("tenant_id", "email", name="uq_users_tenant_email"),
        UniqueConstraint("tenant_id", "username", name="uq_users_tenant_username"),
        Index("ix_users_tenant_role", "tenant_id", "role"),
    )

    # SuperAdmin için tenant_id NULL olabilir; diğer roller için Tenant zorunludur.
    tenant_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )

    # Roller: 'superadmin', 'school_admin', 'teacher', 'student', 'parent'
    role: Mapped[str] = mapped_column(String(50), nullable=False, index=True, default="student")
    
    email: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    username: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    phone_number: Mapped[str | None] = mapped_column(String(30), nullable=True)

    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_superuser: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # İlişkiler
    tenant: Mapped[Tenant | None] = relationship("Tenant", back_populates="users")
    student_profile: Mapped[StudentProfile | None] = relationship(
        "StudentProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    teacher_profile: Mapped[TeacherProfile | None] = relationship(
        "TeacherProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    parent_profile: Mapped[ParentProfile | None] = relationship(
        "ParentProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class StudentProfile(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Öğrenciye özel akademik, gamification ve durum verileri."""

    __tablename__ = "student_profiles"
    __table_args__ = (
        UniqueConstraint("tenant_id", "student_number", name="uq_student_profiles_tenant_student_num"),
        UniqueConstraint("user_id", name="uq_student_profiles_user_id"),
        Index("ix_student_profiles_tenant_grade", "tenant_id", "grade_level"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_number: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    national_id: Mapped[str | None] = mapped_column(String(20), nullable=True)
    grade_level: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
    
    branch_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("branches.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    target_major: Mapped[str | None] = mapped_column(String(100), nullable=True)
    current_level: Mapped[str | None] = mapped_column(String(50), nullable=True, default="B1")
    streak_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    xp_total: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Otomatik Kayıt Motoru (Auto-Save State): Aktif filtreler, çözülen soru, sayfa konumu vb.
    auto_save_state: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)

    # İlişkiler
    user: Mapped[User] = relationship("User", back_populates="student_profile")
    branch: Mapped[Branch | None] = relationship("Branch", lazy="selectin")


class TeacherProfile(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Öğretmen branş ve çalışma durumu modeli."""

    __tablename__ = "teacher_profiles"
    __table_args__ = (
        UniqueConstraint("user_id", name="uq_teacher_profiles_user_id"),
        Index("ix_teacher_profiles_tenant_branch", "tenant_id", "branch_name"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    branch_name: Mapped[str] = mapped_column(String(100), nullable=False)
    title: Mapped[str | None] = mapped_column(String(100), nullable=True, default="Öğretmen")
    auto_save_state: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)

    user: Mapped[User] = relationship("User", back_populates="teacher_profile")


class ParentProfile(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Veli profil modeli."""

    __tablename__ = "parent_profiles"
    __table_args__ = (
        UniqueConstraint("user_id", name="uq_parent_profiles_user_id"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    occupation: Mapped[str | None] = mapped_column(String(100), nullable=True)
    auto_save_state: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)

    user: Mapped[User] = relationship("User", back_populates="parent_profile")


class ParentStudentLink(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Veli ve Öğrenci arasındaki eşleşme tablosu (Tenant izole)."""

    __tablename__ = "parent_student_links"
    __table_args__ = (
        UniqueConstraint("tenant_id", "parent_user_id", "student_user_id", name="uq_parent_student_link"),
    )

    parent_user_id: Mapped[uuid.UUID] = mapped_column(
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
    relationship_type: Mapped[str] = mapped_column(String(50), default="veli", nullable=False)
