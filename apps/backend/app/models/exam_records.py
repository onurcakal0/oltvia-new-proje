"""
OLTVIA — Sınav Sonuçları Modelleri (Okul Sınavları + TYT/AYT Denemeleri).

Okul tarafı (MEB düzeni):
* SchoolExam           : Şube + ders + dönem bazında bir sınav tanımı
                         (dönem başına 2 yazılı + 2 ders içi performans).
* SchoolExamResult     : Bir öğrencinin o sınavdan aldığı puan.

Deneme tarafı (YKS):
* TrialExam            : TYT veya AYT denemesinin tanımı (yayın, tarih).
* TrialExamResult      : Öğrencinin denemedeki toplam neti ve sıralamaları
                         (sınıf / kurum / ilçe / il / Türkiye).
* TrialExamSectionResult: Ders bazlı doğru-yanlış-boş dökümü.
* TrialExamTopicStat   : Konu ve kazanım bazlı yanlış analizi.

Net hesabı ÖSYM kuralıdır: net = doğru - (yanlış / 4). Hesap tek bir yerde,
`TrialExamSectionResult.net` property'sinde tutulur.
"""

from __future__ import annotations

import uuid
from datetime import date

from sqlalchemy import (
    Boolean,
    Date,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TenantScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin

# --------------------------------------------------------------------------- sabitler

#: Okul sınavı türleri.
EXAM_TYPE_WRITTEN = "yazili"
EXAM_TYPE_PERFORMANCE = "performans"

#: TYT bölümleri ve soru sayıları (ÖSYM 2024+ düzeni).
TYT_SECTIONS: dict[str, tuple[str, int]] = {
    "turkce": ("Türkçe", 40),
    "sosyal": ("Sosyal Bilimler", 20),
    "matematik": ("Temel Matematik", 40),
    "fen": ("Fen Bilimleri", 20),
}

#: AYT bölümleri ve soru sayıları (Sayısal + Eşit Ağırlık + Sözel havuzu).
AYT_SECTIONS: dict[str, tuple[str, int]] = {
    "matematik": ("Matematik", 40),
    "fizik": ("Fizik", 14),
    "kimya": ("Kimya", 13),
    "biyoloji": ("Biyoloji", 13),
    "edebiyat": ("Türk Dili ve Edebiyatı", 24),
    "tarih1": ("Tarih-1", 10),
    "cografya1": ("Coğrafya-1", 6),
}


def section_catalog(exam_type: str) -> dict[str, tuple[str, int]]:
    """Sınav türüne göre bölüm kataloğunu döndürür."""
    return AYT_SECTIONS if exam_type.upper() == "AYT" else TYT_SECTIONS


# --------------------------------------------------------------------------- okul sınavları


class SchoolExam(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """
    Bir şubenin bir dersten, bir dönemdeki tek bir sınavı.

    `term` 1 veya 2, `sequence` o dönemdeki kaçıncı sınav olduğudur. Böylece
    "1. dönem 2. yazılı" veya "2. dönem 1. performans" tekil olarak adreslenir.
    """

    __tablename__ = "school_exams"
    __table_args__ = (
        UniqueConstraint(
            "tenant_id",
            "branch_id",
            "subject_name",
            "academic_year",
            "term",
            "exam_type",
            "sequence",
            name="uq_school_exams_slot",
        ),
        Index("ix_school_exams_branch_term", "branch_id", "academic_year", "term"),
    )

    branch_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("branches.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # Ders, müfredat tablosuna bağlanabilir; bağlanamadığında ad üzerinden tutulur.
    subject_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("subjects.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    subject_name: Mapped[str] = mapped_column(String(120), nullable=False, index=True)

    academic_year: Mapped[str] = mapped_column(String(20), nullable=False, default="2026-2027")
    term: Mapped[int] = mapped_column(Integer, nullable=False)  # 1 | 2
    exam_type: Mapped[str] = mapped_column(String(20), nullable=False)  # yazili | performans
    sequence: Mapped[int] = mapped_column(Integer, nullable=False, default=1)  # 1 | 2

    title: Mapped[str | None] = mapped_column(String(160), nullable=True)
    exam_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    max_score: Mapped[int] = mapped_column(Integer, nullable=False, default=100)
    teacher_user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    results: Mapped[list[SchoolExamResult]] = relationship(
        "SchoolExamResult",
        back_populates="exam",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    @property
    def slot_label(self) -> str:
        kind = "Yazılı" if self.exam_type == EXAM_TYPE_WRITTEN else "Performans"
        return f"{self.sequence}. {kind}"


class SchoolExamResult(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Bir öğrencinin bir okul sınavından aldığı puan."""

    __tablename__ = "school_exam_results"
    __table_args__ = (
        UniqueConstraint("exam_id", "student_user_id", name="uq_school_exam_results_student"),
        Index("ix_school_exam_results_student", "student_user_id"),
    )

    exam_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("school_exams.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    score: Mapped[float | None] = mapped_column(Float, nullable=True)
    is_absent: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    note: Mapped[str | None] = mapped_column(String(255), nullable=True)

    exam: Mapped[SchoolExam] = relationship("SchoolExam", back_populates="results")


# --------------------------------------------------------------------------- denemeler


class TrialExam(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Bir TYT veya AYT denemesi."""

    __tablename__ = "trial_exams"
    __table_args__ = (
        Index("ix_trial_exams_tenant_type_date", "tenant_id", "exam_type", "exam_date"),
    )

    name: Mapped[str] = mapped_column(String(160), nullable=False)
    exam_type: Mapped[str] = mapped_column(String(10), nullable=False, index=True)  # TYT | AYT
    publisher: Mapped[str | None] = mapped_column(String(120), nullable=True)
    exam_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    academic_year: Mapped[str] = mapped_column(String(20), nullable=False, default="2026-2027")
    # Denemeye katılan toplam öğrenci sayıları (sıralama paydası).
    participant_count_country: Mapped[int | None] = mapped_column(Integer, nullable=True)

    results: Mapped[list[TrialExamResult]] = relationship(
        "TrialExamResult",
        back_populates="exam",
        cascade="all, delete-orphan",
    )


class TrialExamResult(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """
    Öğrencinin bir denemedeki genel sonucu.

    Sıralamalar beş kademede tutulur: sınıf, kurum, ilçe, il, Türkiye.
    Her kademe için hem sıra hem de toplam katılımcı saklanır; yüzdelik dilim
    bu ikisinden hesaplanır.
    """

    __tablename__ = "trial_exam_results"
    __table_args__ = (
        UniqueConstraint("trial_exam_id", "student_user_id", name="uq_trial_exam_results_student"),
        Index("ix_trial_exam_results_student", "student_user_id"),
    )

    trial_exam_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("trial_exams.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    branch_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("branches.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    total_net: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    score: Mapped[float | None] = mapped_column(Float, nullable=True)  # Ham puan (ör. 400'lük)

    rank_class: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rank_class_total: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rank_school: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rank_school_total: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rank_district: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rank_district_total: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rank_province: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rank_province_total: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rank_country: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rank_country_total: Mapped[int | None] = mapped_column(Integer, nullable=True)

    exam: Mapped[TrialExam] = relationship("TrialExam", back_populates="results")
    sections: Mapped[list[TrialExamSectionResult]] = relationship(
        "TrialExamSectionResult",
        back_populates="result",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    topic_stats: Mapped[list[TrialExamTopicStat]] = relationship(
        "TrialExamTopicStat",
        back_populates="result",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class TrialExamSectionResult(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """Denemenin bir bölümündeki (ders) doğru-yanlış-boş dökümü."""

    __tablename__ = "trial_exam_section_results"
    __table_args__ = (
        UniqueConstraint("result_id", "section_code", name="uq_trial_section_results_section"),
    )

    result_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("trial_exam_results.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    section_code: Mapped[str] = mapped_column(String(40), nullable=False)
    section_name: Mapped[str] = mapped_column(String(120), nullable=False)
    total_questions: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    correct_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    wrong_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    blank_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    # Aynı bölümdeki sınıf/okul ortalaması — karşılaştırma için.
    class_avg_net: Mapped[float | None] = mapped_column(Float, nullable=True)

    result: Mapped[TrialExamResult] = relationship("TrialExamResult", back_populates="sections")

    @property
    def net(self) -> float:
        """ÖSYM net kuralı: doğru - yanlış/4."""
        return round(self.correct_count - (self.wrong_count / 4), 2)


class TrialExamTopicStat(Base, UUIDPrimaryKeyMixin, TenantScopedMixin, TimestampMixin):
    """
    Konu ve kazanım bazlı yanlış analizi.

    `outcome_id` müfredattaki kazanıma bağlanabildiğinde doldurulur; deneme
    yayınının kendi konu etiketiyle geldiği durumlar için ad alanları da tutulur.
    """

    __tablename__ = "trial_exam_topic_stats"
    __table_args__ = (
        Index("ix_trial_topic_stats_result_section", "result_id", "section_code"),
    )

    result_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("trial_exam_results.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    section_code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    section_name: Mapped[str] = mapped_column(String(120), nullable=False)

    topic_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("curriculum_topics.id", ondelete="SET NULL"),
        nullable=True,
    )
    topic_name: Mapped[str] = mapped_column(String(255), nullable=False)
    outcome_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("learning_outcomes.id", ondelete="SET NULL"),
        nullable=True,
    )
    outcome_code: Mapped[str | None] = mapped_column(String(50), nullable=True)
    outcome_description: Mapped[str | None] = mapped_column(Text, nullable=True)

    total_questions: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    correct_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    wrong_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    blank_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    result: Mapped[TrialExamResult] = relationship("TrialExamResult", back_populates="topic_stats")

    @property
    def accuracy(self) -> float:
        """Doğru oranı (0-100). Soru yoksa 0."""
        if self.total_questions <= 0:
            return 0.0
        return round(self.correct_count / self.total_questions * 100, 1)
