"""
OLTVIA — Sınav Sonuçları Analiz Servisi.

Tüm hesaplar burada toplanır; router yalnızca sonucu servis eder.

İçerik:
* Okul karnesi: ders bazlı yazılı/performans notları, sınıf ortalaması,
  öğrencinin dönem ortalaması ve MEB belge durumu (Takdir / Teşekkür).
* Deneme analizi: ÖSYM net hesabı, beş kademeli sıralama, yüzdelik dilim,
  konu-kazanım bazlı yanlış dökümü, en çok yanlış/doğru yapılan konular ve
  sınavın risk durumu.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from typing import Any, Iterable

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.exam_records import (
    EXAM_TYPE_PERFORMANCE,
    EXAM_TYPE_WRITTEN,
    SchoolExam,
    SchoolExamResult,
    TrialExam,
    TrialExamResult,
)

# --------------------------------------------------------------------------- belge kuralları

#: MEB Ortaöğretim Yönetmeliği m.57: yıl sonu başarı puanı 70,00-84,99 Teşekkür;
#: 85,00 ve üzeri Takdir. Her iki belge için de tüm derslerden geçer not şartı aranır.
TAKDIR_THRESHOLD = 85.0
TESEKKUR_THRESHOLD = 70.0
PASSING_SUBJECT_SCORE = 50.0


def resolve_certificate(term_average: float | None, subject_averages: Iterable[float]) -> dict[str, Any]:
    """
    Dönem ortalamasına ve ders ortalamalarına göre belge durumunu belirler.

    Hiçbir dersten 50'nin altında kalmamak şartıyla:
      ortalama >= 85 -> Takdir Belgesi
      ortalama >= 70 -> Teşekkür Belgesi
    """
    if term_average is None:
        return {"code": "yok", "label": "Henüz belirlenmedi", "eligible": False, "reason": "Not girişi tamamlanmadı."}

    failing = [a for a in subject_averages if a < PASSING_SUBJECT_SCORE]
    if failing:
        return {
            "code": "yok",
            "label": "Belge Alamıyor",
            "eligible": False,
            "reason": f"{len(failing)} dersin ortalaması {PASSING_SUBJECT_SCORE:.0f} puanın altında.",
        }

    if term_average >= TAKDIR_THRESHOLD:
        return {"code": "takdir", "label": "Takdir Belgesi", "eligible": True,
                "reason": f"Dönem ortalaması {term_average:.2f} (>= {TAKDIR_THRESHOLD:.0f})."}
    if term_average >= TESEKKUR_THRESHOLD:
        return {"code": "tesekkur", "label": "Teşekkür Belgesi", "eligible": True,
                "reason": f"Dönem ortalaması {term_average:.2f} (>= {TESEKKUR_THRESHOLD:.0f})."}

    return {
        "code": "yok",
        "label": "Belge Alamıyor",
        "eligible": False,
        "reason": f"Dönem ortalaması {term_average:.2f}, Teşekkür için {TESEKKUR_THRESHOLD:.0f} gerekiyor.",
    }


def _avg(values: list[float]) -> float | None:
    return round(sum(values) / len(values), 2) if values else None


# --------------------------------------------------------------------------- okul karnesi


@dataclass(frozen=True, slots=True)
class SchoolReportCard:
    academic_year: str
    terms: list[dict[str, Any]]
    overall_average: float | None

    def as_dict(self) -> dict[str, Any]:
        return {
            "academic_year": self.academic_year,
            "terms": self.terms,
            "overall_average": self.overall_average,
        }


async def build_school_report_card(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID,
    branch_id: uuid.UUID | None,
    academic_year: str,
) -> SchoolReportCard:
    """
    Öğrencinin okul karnesini kurar.

    Her ders için dönem başına 2 yazılı + 2 performans notu, sınıf ortalaması ve
    ders ortalaması; dönem sonunda genel ortalama ve belge durumu döner.
    Sınıf ortalaması aynı sınavın TÜM öğrenci sonuçlarından hesaplanır.
    """
    stmt = (
        select(SchoolExam)
        .options(selectinload(SchoolExam.results))
        .where(
            SchoolExam.tenant_id == tenant_id,
            SchoolExam.academic_year == academic_year,
        )
        .order_by(SchoolExam.term, SchoolExam.subject_name, SchoolExam.exam_type, SchoolExam.sequence)
    )
    if branch_id is not None:
        stmt = stmt.where(SchoolExam.branch_id == branch_id)

    exams = (await db.execute(stmt)).scalars().all()

    # term -> subject -> veri
    by_term: dict[int, dict[str, dict[str, Any]]] = {}

    for exam in exams:
        subject_bucket = by_term.setdefault(exam.term, {}).setdefault(
            exam.subject_name,
            {"subject_name": exam.subject_name, "written": [], "performance": [], "subject_average": None,
             "class_average": None},
        )

        scores = [r.score for r in exam.results if r.score is not None and not r.is_absent]
        class_avg = _avg(scores)

        mine = next((r for r in exam.results if r.student_user_id == student_user_id), None)

        entry = {
            "exam_id": str(exam.id),
            "sequence": exam.sequence,
            "label": exam.slot_label,
            "title": exam.title,
            "exam_date": exam.exam_date.isoformat() if exam.exam_date else None,
            "max_score": exam.max_score,
            "score": None if mine is None or mine.is_absent else mine.score,
            "is_absent": bool(mine.is_absent) if mine else False,
            "class_average": class_avg,
            # Öğrencinin sınıf ortalamasına göre farkı (pozitif = ortalamanın üstünde)
            "delta_to_class": (
                round(mine.score - class_avg, 2)
                if mine and mine.score is not None and not mine.is_absent and class_avg is not None
                else None
            ),
        }

        key = "written" if exam.exam_type == EXAM_TYPE_WRITTEN else "performance"
        subject_bucket[key].append(entry)

    terms_out: list[dict[str, Any]] = []
    all_term_averages: list[float] = []

    for term in sorted(by_term.keys()):
        subjects_out: list[dict[str, Any]] = []
        subject_avgs: list[float] = []

        for subject_name in sorted(by_term[term].keys()):
            bucket = by_term[term][subject_name]
            own_scores = [
                e["score"]
                for e in bucket["written"] + bucket["performance"]
                if e["score"] is not None
            ]
            class_avgs = [
                e["class_average"]
                for e in bucket["written"] + bucket["performance"]
                if e["class_average"] is not None
            ]
            bucket["subject_average"] = _avg(own_scores)
            bucket["class_average"] = _avg(class_avgs)
            if bucket["subject_average"] is not None:
                subject_avgs.append(bucket["subject_average"])
            subjects_out.append(bucket)

        term_average = _avg(subject_avgs)
        if term_average is not None:
            all_term_averages.append(term_average)

        terms_out.append({
            "term": term,
            "label": f"{term}. Dönem",
            "subjects": subjects_out,
            "term_average": term_average,
            "class_average": _avg([s["class_average"] for s in subjects_out if s["class_average"] is not None]),
            "certificate": resolve_certificate(term_average, subject_avgs),
        })

    return SchoolReportCard(
        academic_year=academic_year,
        terms=terms_out,
        overall_average=_avg(all_term_averages),
    )


# --------------------------------------------------------------------------- deneme analizi


def _percentile(rank: int | None, total: int | None) -> float | None:
    """İlk %X dilimi. rank=1, total=100 -> 1.0 (ilk %1)."""
    if not rank or not total or total <= 0:
        return None
    return round(rank / total * 100, 2)


def _rank_block(rank: int | None, total: int | None, label: str) -> dict[str, Any]:
    return {
        "label": label,
        "rank": rank,
        "total": total,
        "percentile": _percentile(rank, total),
    }


def assess_risk(sections: list[dict[str, Any]], net_trend: list[float]) -> dict[str, Any]:
    """
    Sınavın risk durumunu belirler.

    Üç sinyal birleştirilir:
      1. Yanlış/doğru oranı yüksek bölümler (bilgi eksiği değil, yanlış seçim riski).
      2. Boş bırakma oranı (zaman yönetimi / çekingenlik riski).
      3. Son denemelere göre net eğilimi (düşüş riski).
    """
    signals: list[str] = []
    score = 0

    total_q = sum(s["total_questions"] for s in sections) or 1
    total_wrong = sum(s["wrong_count"] for s in sections)
    total_blank = sum(s["blank_count"] for s in sections)

    wrong_ratio = total_wrong / total_q
    blank_ratio = total_blank / total_q

    if wrong_ratio >= 0.30:
        score += 2
        signals.append(f"Yanlış oranı %{wrong_ratio * 100:.0f} — net kaybı yüksek.")
    elif wrong_ratio >= 0.18:
        score += 1
        signals.append(f"Yanlış oranı %{wrong_ratio * 100:.0f} — dikkat edilmeli.")

    if blank_ratio >= 0.25:
        score += 2
        signals.append(f"Boş oranı %{blank_ratio * 100:.0f} — süre yönetimi veya konu eksiği.")
    elif blank_ratio >= 0.15:
        score += 1
        signals.append(f"Boş oranı %{blank_ratio * 100:.0f} — soru seçimi gözden geçirilmeli.")

    if len(net_trend) >= 2:
        change = net_trend[-1] - net_trend[-2]
        if change <= -5:
            score += 2
            signals.append(f"Net önceki denemeye göre {abs(change):.2f} düştü.")
        elif change < 0:
            score += 1
            signals.append(f"Net hafif düşüşte ({change:.2f}).")
        elif change > 0:
            signals.append(f"Net önceki denemeye göre {change:.2f} arttı.")

    weak = [s["section_name"] for s in sections if s["total_questions"] and s["net"] / s["total_questions"] < 0.35]
    if len(weak) >= 3:
        score += 2
        signals.append(f"{len(weak)} derste net oranı %35'in altında: {', '.join(weak[:3])}.")
    elif weak:
        score += 1
        signals.append(f"Zayıf ders: {', '.join(weak)}.")

    if score >= 5:
        level, label = "high", "Yüksek Risk"
    elif score >= 3:
        level, label = "medium", "Orta Risk"
    else:
        level, label = "low", "Düşük Risk"

    if not signals:
        signals.append("Belirgin bir risk sinyali yok, istikrarlı bir sonuç.")

    return {"level": level, "label": label, "score": score, "signals": signals}


async def build_trial_exam_analysis(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID,
    result: TrialExamResult,
    exam: TrialExam,
    net_trend: list[float],
) -> dict[str, Any]:
    """Tek bir denemenin tam analizini kurar."""
    sections = []
    for s in sorted(result.sections, key=lambda x: x.section_name):
        sections.append({
            "section_code": s.section_code,
            "section_name": s.section_name,
            "total_questions": s.total_questions,
            "correct_count": s.correct_count,
            "wrong_count": s.wrong_count,
            "blank_count": s.blank_count,
            "net": s.net,
            "max_net": s.total_questions,
            "class_avg_net": s.class_avg_net,
            "delta_to_class": round(s.net - s.class_avg_net, 2) if s.class_avg_net is not None else None,
            "accuracy": round(s.correct_count / s.total_questions * 100, 1) if s.total_questions else 0.0,
        })

    topics = []
    for t in result.topic_stats:
        topics.append({
            "section_code": t.section_code,
            "section_name": t.section_name,
            "topic_name": t.topic_name,
            "outcome_code": t.outcome_code,
            "outcome_description": t.outcome_description,
            "total_questions": t.total_questions,
            "correct_count": t.correct_count,
            "wrong_count": t.wrong_count,
            "blank_count": t.blank_count,
            "accuracy": t.accuracy,
        })

    # En çok yanlış: önce yanlış sayısı, sonra düşük doğruluk.
    most_wrong = sorted(topics, key=lambda t: (-t["wrong_count"], t["accuracy"]))[:8]
    # En çok doğru: önce doğru sayısı, sonra yüksek doğruluk.
    most_correct = sorted(topics, key=lambda t: (-t["correct_count"], -t["accuracy"]))[:8]

    totals = {
        "total_questions": sum(s["total_questions"] for s in sections),
        "correct_count": sum(s["correct_count"] for s in sections),
        "wrong_count": sum(s["wrong_count"] for s in sections),
        "blank_count": sum(s["blank_count"] for s in sections),
        "net": round(sum(s["net"] for s in sections), 2),
    }

    return {
        "exam": {
            "id": str(exam.id),
            "name": exam.name,
            "exam_type": exam.exam_type,
            "publisher": exam.publisher,
            "exam_date": exam.exam_date.isoformat(),
        },
        "totals": totals,
        "score": result.score,
        "sections": sections,
        "rankings": {
            "class": _rank_block(result.rank_class, result.rank_class_total, "Sınıf"),
            "school": _rank_block(result.rank_school, result.rank_school_total, "Kurum"),
            "district": _rank_block(result.rank_district, result.rank_district_total, "İlçe"),
            "province": _rank_block(result.rank_province, result.rank_province_total, "İl"),
            "country": _rank_block(result.rank_country, result.rank_country_total, "Türkiye"),
        },
        "topics": topics,
        "most_wrong_topics": most_wrong,
        "most_correct_topics": most_correct,
        "risk": assess_risk(sections, net_trend),
        "net_trend": net_trend,
    }
