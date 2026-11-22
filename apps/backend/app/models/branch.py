"""
OLTVIA — Sınıf / Şube (Branch) ve Öğretmen Atama Veri Modelleri.

A okulunun 10-A şubesi ile B okulunun 10-A şubesi benzersiz tenant_id ile
tamamen izole edilir ve çakışamaz.
"""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING
from sqlalchemy import Boolean, ForeignKey, Index, Integer, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, SoftDeleteMixin, TenantScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.tenant import Tenant
    from app.models.user import User


class Branch(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin, SoftDeleteMixin):
    """Okul içindeki sınıf şubesi (Örn: 10-A, 11-B)."""

    __tablename__ = "branches"
    __table_args__ = (
        UniqueConstraint("tenant_id", "academic_year", "name", name="uq_branches_tenant_year_name"),
        Index("ix_branches_tenant_grade", "tenant_id", "grade_level"),
    )

    name: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    grade_level: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    academic_year: Mapped[str] = mapped_column(String(20), nullable=False, default="2024-2025")
    classroom_capacity: Mapped[int] = mapped_column(Integer, default=30, nullable=False)

    tenant: Mapped[Tenant] = relationship("Tenant", back_populates="branches")
    assignments: Mapped[list[BranchTeacherAssignment]] = relationship(
        "BranchTeacherAssignment",
        back_populates="branch",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class BranchTeacherAssignment(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Bir öğretmenin belirli bir şubeye ve derse atanması."""

    __tablename__ = "branch_teacher_assignments"
    __table_args__ = (
        UniqueConstraint(
            "tenant_id",
            "branch_id",
            "teacher_user_id",
            "subject_id",
            name="uq_branch_teacher_subject_assign",
        ),
    )

    branch_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("branches.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    teacher_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    subject_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("subjects.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    is_class_advisor: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    branch: Mapped[Branch] = relationship("Branch", back_populates="assignments")
    teacher: Mapped[User] = relationship("User", lazy="selectin")
