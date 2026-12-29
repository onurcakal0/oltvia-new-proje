"""
OLTVIA — YKS Not & Hedef Analizi Servis Katmanı.

* Tek Gerçeklik Kaynağı: Sisteme girilen tüm `TrialExam`, `TrialExamResult`,
  `TrialExamSectionResult`, `TrialExamTopicStat` ve `StudentGoal` kayıtlarından
  otomatik TYT/AYT net gelişimi, hedef farkı, ders bazlı analiz ve tahmini
  ÖSYM puan/sıralama hesaplar.
* Yeni bir deneme girildiğinde veya hedef güncellendiğinde `progress_hub`
  üzerinden 4 role (Öğrenci, Öğretmen, Veli, Okul İdaresi) anlık yayın yapar.
"""

from __future__ import annotations

import uuid
from collections import defaultdict
from datetime import UTC, date, datetime, timedelta
from typing import Any

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.models.branch import Branch
from app.models.exam_records import (
    AYT_SECTIONS,
    TYT_SECTIONS,
    TrialExam,
    TrialExamResult,
    TrialExamSectionResult,
    section_catalog,
)
from app.models.student_records import StudentGoal
from app.models.user import StudentProfile, User

DEFAULT_TYT_TARGET = 100.0
DEFAULT_AYT_TARGET = 65.0


def estimate_yks_scores(tyt_net: float, ayt_net: float) -> dict[str, Any]:
    """ÖSYM katsayılarına yakın ham/yerleştirme puan ve yaklaşık sıralama tahmini."""
    tyt_score = round(min(500.0, max(100.0, 100.0 + tyt_net * 3.33)), 2)
    ayt_score = round(min(500.0, max(100.0, 100.0 + tyt_net * 1.32 + ayt_net * 3.02)), 2)

    # Yerleştirme puanına göre sade, gerçekçi Türkiye sıralama bandı tahmini
    if ayt_score >= 490:
        est_rank = 1200
    elif ayt_score >= 470:
        est_rank = int(1200 + (490 - ayt_score) * 380)
    elif ayt_score >= 430:
        est_rank = int(8800 + (470 - ayt_score) * 850)
    elif ayt_score >= 380:
        est_rank = int(42800 + (430 - ayt_score) * 1900)
    elif ayt_score >= 320:
        est_rank = int(137800 + (380 - ayt_score) * 3500)
    else:
        est_rank = int(347800 + max(0.0, 320 - ayt_score) * 5200)

    return {
        "tyt_score": tyt_score,
        "ayt_score": ayt_score,
        "estimated_rank": est_rank,
    }


async def get_yks_targets(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID,
    profile: StudentProfile,
) -> dict[str, Any]:
    goals = (
        await db.execute(
            select(StudentGoal).where(
                StudentGoal.tenant_id == tenant_id,
                StudentGoal.student_user_id == student_user_id,
                StudentGoal.status == "active",
                StudentGoal.goal_type.in_(["tyt_net", "ayt_net"]),
            )
        )
    ).scalars().all()

    tyt_target = DEFAULT_TYT_TARGET
    ayt_target = DEFAULT_AYT_TARGET
    for g in goals:
        if g.goal_type == "tyt_net" and g.target_value > 0:
            tyt_target = round(float(g.target_value), 2)
        elif g.goal_type == "ayt_net" and g.target_value > 0:
            ayt_target = round(float(g.target_value), 2)

    return {
        "target_major": profile.target_major or "Henüz belirlenmedi",
        "tyt_target": tyt_target,
        "ayt_target": ayt_target,
    }


async def upsert_yks_targets(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID,
    target_major: str | None,
    tyt_target: float,
    ayt_target: float,
) -> dict[str, Any]:
    profile = (
        await db.execute(
            select(StudentProfile).where(
                StudentProfile.tenant_id == tenant_id,
                StudentProfile.user_id == student_user_id,
            )
        )
    ).scalars().first()
    if not profile:
        raise NotFoundError("Öğrenci profili bulunamadı.")

    if target_major is not None and target_major.strip():
        profile.target_major = target_major.strip()

    today = date.today()
    end_d = today + timedelta(days=365)
    desired = {"tyt_net": float(tyt_target), "ayt_net": float(ayt_target)}

    existing = (
        await db.execute(
            select(StudentGoal).where(
                StudentGoal.tenant_id == tenant_id,
                StudentGoal.student_user_id == student_user_id,
                StudentGoal.status == "active",
                StudentGoal.goal_type.in_(list(desired.keys())),
            )
        )
    ).scalars().all()
    by_type = {g.goal_type: g for g in existing}

    for gtype, val in desired.items():
        if gtype in by_type:
            by_type[gtype].target_value = val
            by_type[gtype].end_date = end_d
        else:
            db.add(
                StudentGoal(
                    tenant_id=tenant_id,
                    student_user_id=student_user_id,
                    goal_type=gtype,
                    target_value=val,
                    current_value=0.0,
                    start_date=today,
                    end_date=end_d,
                    status="active",
                )
            )

    await db.flush()
    return {
        "target_major": profile.target_major or "Henüz belirlenmedi",
        "tyt_target": round(tyt_target, 2),
        "ayt_target": round(ayt_target, 2),
    }


async def record_trial_exam_for_student(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID,
    exam_type: str,
    name: str,
    publisher: str | None,
    exam_date: date,
    sections_input: list[dict[str, Any]],
) -> TrialExamResult:
    """Yeni bir TYT/AYT deneme sonucunu veritabanına yazar (ÖSYM net kuralıyla)."""
    profile = (
        await db.execute(
            select(StudentProfile).where(
                StudentProfile.tenant_id == tenant_id,
                StudentProfile.user_id == student_user_id,
            )
        )
    ).scalars().first()
    if not profile:
        raise NotFoundError("Öğrenci profili bulunamadı.")

    et = exam_type.upper()
    catalog = section_catalog(et)

    exam = TrialExam(
        tenant_id=tenant_id,
        name=name,
        exam_type=et,
        publisher=publisher or "Bireysel / Kurum Denemesi",
        exam_date=exam_date,
    )
    db.add(exam)
    await db.flush()

    total_net = 0.0
    section_rows: list[TrialExamSectionResult] = []
    for item in sections_input:
        code = str(item["section_code"])
        cat_name, cat_q = catalog.get(code, (code.title(), int(item.get("total_questions") or 40)))
        correct = max(0, int(item.get("correct_count", 0)))
        wrong = max(0, int(item.get("wrong_count", 0)))
        if correct + wrong > cat_q:
            wrong = max(0, cat_q - correct)
        blank = max(0, cat_q - correct - wrong)
        sec_net = round(correct - (wrong / 4.0), 2)
        total_net += sec_net
        section_rows.append(
            TrialExamSectionResult(
                tenant_id=tenant_id,
                section_code=code,
                section_name=cat_name,
                total_questions=cat_q,
                correct_count=correct,
                wrong_count=wrong,
                blank_count=blank,
            )
        )

    total_net = round(total_net, 2)
    est = estimate_yks_scores(total_net if et == "TYT" else 0.0, total_net if et == "AYT" else 0.0)
    score = est["tyt_score"] if et == "TYT" else est["ayt_score"]

    res_row = TrialExamResult(
        tenant_id=tenant_id,
        trial_exam_id=exam.id,
        student_user_id=student_user_id,
        branch_id=profile.branch_id,
        total_net=total_net,
        score=score,
    )
    db.add(res_row)
    await db.flush()

    for sr in section_rows:
        sr.result_id = res_row.id
        db.add(sr)

    await db.flush()
    return res_row


async def get_student_yks_analytics(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID,
) -> dict[str, Any]:
    row = (
        await db.execute(
            select(User, StudentProfile, Branch.name)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .outerjoin(Branch, Branch.id == StudentProfile.branch_id)
            .where(User.id == student_user_id, User.tenant_id == tenant_id)
        )
    ).first()
    if not row:
        raise NotFoundError("Öğrenci profili bulunamadı.")
    student_user, profile, branch_name = row

    targets = await get_yks_targets(db, tenant_id, student_user_id, profile)

    exam_rows = (
        await db.execute(
            select(TrialExamResult, TrialExam)
            .join(TrialExam, TrialExam.id == TrialExamResult.trial_exam_id)
            .where(
                TrialExamResult.tenant_id == tenant_id,
                TrialExamResult.student_user_id == student_user_id,
            )
            .order_by(TrialExam.exam_date.asc(), TrialExam.created_at.asc())
        )
    ).all()

    tyt_series: list[dict[str, Any]] = []
    ayt_series: list[dict[str, Any]] = []

    section_history_tyt: dict[str, list[dict[str, Any]]] = defaultdict(list)
    section_history_ayt: dict[str, list[dict[str, Any]]] = defaultdict(list)
    topic_agg: dict[tuple[str, str], dict[str, Any]] = {}

    for res, exam in exam_rows:
        et = (exam.exam_type or "TYT").upper()
        secs = [
            {
                "section_code": s.section_code,
                "section_name": s.section_name,
                "total_questions": s.total_questions,
                "correct": s.correct_count,
                "wrong": s.wrong_count,
                "blank": s.blank_count,
                "net": s.net,
                "class_avg_net": s.class_avg_net,
            }
            for s in res.sections
        ]
        item = {
            "result_id": str(res.id),
            "exam_id": str(exam.id),
            "exam_type": et,
            "name": exam.name,
            "publisher": exam.publisher or "OLTVIA",
            "exam_date": exam.exam_date.isoformat(),
            "total_net": round(float(res.total_net), 2),
            "score": round(float(res.score), 2) if res.score is not None else None,
            "rank_class": res.rank_class,
            "rank_class_total": res.rank_class_total,
            "rank_school": res.rank_school,
            "rank_school_total": res.rank_school_total,
            "rank_country": res.rank_country,
            "rank_country_total": res.rank_country_total,
            "sections": secs,
        }
        if et == "AYT":
            ayt_series.append(item)
            for sc in secs:
                section_history_ayt[sc["section_code"]].append(sc)
        else:
            tyt_series.append(item)
            for sc in secs:
                section_history_tyt[sc["section_code"]].append(sc)

        for ts in res.topic_stats:
            key = (ts.section_name, ts.topic_name)
            if key not in topic_agg:
                topic_agg[key] = {
                    "subject": ts.section_name,
                    "topic": ts.topic_name,
                    "wrong_total": 0,
                    "blank_total": 0,
                    "exam_count": 0,
                }
            topic_agg[key]["wrong_total"] += int(ts.wrong_count or 0)
            topic_agg[key]["blank_total"] += int(ts.blank_count or 0)
            topic_agg[key]["exam_count"] += 1

    def _summarize(series: list[dict[str, Any]], target: float) -> dict[str, Any]:
        if not series:
            return {
                "last": None,
                "prev": None,
                "delta": None,
                "avg": None,
                "best": None,
                "gap": round(target, 2),
                "progress_pct": 0,
            }
        nets = [x["total_net"] for x in series]
        last_v = nets[-1]
        prev_v = nets[-2] if len(nets) >= 2 else None
        delta = round(last_v - prev_v, 2) if prev_v is not None else None
        return {
            "last": last_v,
            "prev": prev_v,
            "delta": delta,
            "avg": round(sum(nets) / len(nets), 2),
            "best": max(nets),
            "gap": round(max(0.0, target - last_v), 2),
            "progress_pct": min(100, max(0, round((last_v / target) * 100))) if target > 0 else 0,
        }

    tyt_sum = _summarize(tyt_series, targets["tyt_target"])
    ayt_sum = _summarize(ayt_series, targets["ayt_target"])

    est = estimate_yks_scores(tyt_sum["last"] or 0.0, ayt_sum["last"] or 0.0)
    latest_country_rank = next(
        (x["rank_country"] for x in reversed(ayt_series + tyt_series) if x.get("rank_country")),
        est["estimated_rank"],
    )

    def _build_section_cards(hist_map: dict[str, list[dict[str, Any]]], catalog: dict[str, tuple[str, int]]) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        for code, (label, max_q) in catalog.items():
            entries = hist_map.get(code, [])
            if not entries:
                continue
            latest = entries[-1]
            prev = entries[-2] if len(entries) >= 2 else None
            avg_net = round(sum(e["net"] for e in entries) / len(entries), 2)
            out.append({
                "section_code": code,
                "section_name": label,
                "total_questions": max_q,
                "latest_net": latest["net"],
                "avg_net": avg_net,
                "delta": round(latest["net"] - prev["net"], 2) if prev else None,
                "class_avg_net": latest.get("class_avg_net"),
                "latest_correct": latest["correct"],
                "latest_wrong": latest["wrong"],
                "latest_blank": latest["blank"],
                "pct": min(100, max(0, round((latest["net"] / max_q) * 100))) if max_q > 0 else 0,
            })
        return out

    weak_topics = sorted(
        [
            {
                **v,
                "lost_total": v["wrong_total"] + v["blank_total"],
            }
            for v in topic_agg.values()
            if (v["wrong_total"] + v["blank_total"]) > 0
        ],
        key=lambda x: (-x["lost_total"], -x["wrong_total"]),
    )[:8]

    return {
        "student": {
            "id": str(student_user.id),
            "full_name": student_user.full_name,
            "student_number": profile.student_number,
            "branch_name": branch_name or f"{profile.grade_level}. Sınıf",
            "grade_level": profile.grade_level,
        },
        "targets": targets,
        "summary": {
            "tyt": tyt_sum,
            "ayt": ayt_sum,
            "total_trials": len(tyt_series) + len(ayt_series),
            "estimated_tyt_score": est["tyt_score"],
            "estimated_ayt_score": est["ayt_score"],
            "estimated_rank": latest_country_rank,
        },
        "tyt_series": tyt_series,
        "ayt_series": ayt_series,
        "sections": {
            "tyt": _build_section_cards(section_history_tyt, TYT_SECTIONS),
            "ayt": _build_section_cards(section_history_ayt, AYT_SECTIONS),
        },
        "weak_topics": weak_topics,
        "updated_at": datetime.now(UTC).isoformat(),
    }
