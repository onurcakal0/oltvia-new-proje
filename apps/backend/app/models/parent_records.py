"""
OLTVIA — Veli Portalı Sınav Takvimi ve Finansal Kayıtlar Modelleri.

* SchoolExamCalendar: Okul/Şube sınav tarihleri.
* ParentFinancialRecord: Taksit, ödeme ve dekont kayıtları.
"""

from __future__ import annotations

import uuid
from datetime import date, datetime
from sqlalchemy import Date, DateTime, Float, ForeignKey, Index, Integer, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TenantScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin


class SchoolExamCalendar(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Okul sınav takvimi."""

    __tablename__ = "school_exam_calendars"

    branch_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("branches.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    exam_name: Mapped[str] = mapped_column(String(150), nullable=False)
    exam_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    exam_type: Mapped[str] = mapped_column(String(50), default="Yazılı Sınav", nullable=False)


class ParentFinancialRecord(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Veli okul ücreti ve taksit ödeme çizelgesi."""

    __tablename__ = "parent_financial_records"
    __table_args__ = (
        UniqueConstraint(
            "tenant_id",
            "parent_user_id",
            "student_user_id",
            "installment_no",
            name="uq_parent_financial_installment",
        ),
        Index("ix_financial_parent_status", "parent_user_id", "status"),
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
    installment_no: Mapped[int] = mapped_column(Integer, nullable=False)
    amount: Mapped[float] = mapped_column(Float, nullable=False)
    due_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="pending", nullable=False)  # pending, paid, overdue
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
