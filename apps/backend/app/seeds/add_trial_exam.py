"""
OLTVIA — Tek bir deneme sonucu ekleme aracı.

Öğretmen/idare not giriş ekranı henüz olmadığı için denemeler bu araçla eklenir.
Girilen doğru/yanlış sayılarından net, puan, sıralamalar ve kazanım dağılımı
otomatik hesaplanır.

Kullanım (apps/backend içinde):

    # Varsayılan örnek denemeyi ekle
    venv/bin/python -m app.seeds.add_trial_exam

    # Kendi verinle
    venv/bin/python -m app.seeds.add_trial_exam \
        --type TYT --name "Deneme Sınavı 7" --publisher "Palme" --date 2027-02-08 \
        --section turkce=34/4/2 --section matematik=35/3/2 \
        --section fen=16/2/2 --section sosyal=15/3/2

`--section` biçimi: `bölüm_kodu=doğru/yanlış/boş`
TYT bölümleri : turkce, sosyal, matematik, fen
AYT bölümleri : matematik, fizik, kimya, biyoloji, edebiyat, tarih1, cografya1
"""

from __future__ import annotations

import argparse
import asyncio
import random
from datetime import date, datetime

from sqlalchemy import select

from app.core.database import tenant_session
from app.models.branch import Branch
from app.models.exam_records import (
    AYT_SECTIONS,
    TYT_SECTIONS,
    TrialExam,
    TrialExamResult,
    TrialExamSectionResult,
    TrialExamTopicStat,
    section_catalog,
)
from app.models.tenant import Tenant
from app.models.user import StudentProfile, User
from app.seeds.exam_seed import TOPIC_POOL

RNG = random.Random(7)

#: Argüman verilmezse eklenen örnek deneme.
DEFAULT_SECTIONS = {
    "turkce": (34, 4, 2),      # doğru, yanlış, boş
    "matematik": (35, 3, 2),
    "fen": (16, 2, 2),
    "sosyal": (15, 3, 2),
}


def parse_section(raw: str) -> tuple[str, tuple[int, int, int]]:
    """`turkce=34/4/2` -> ("turkce", (34, 4, 2))"""
    try:
        code, counts = raw.split("=", 1)
        c, w, b = (int(x) for x in counts.split("/"))
    except ValueError as exc:
        raise SystemExit(f"Geçersiz --section değeri: {raw!r} (beklenen: kod=doğru/yanlış/boş)") from exc
    return code.strip(), (c, w, b)


async def add_trial_exam(
    *,
    tenant_code: str,
    student_username: str | None,
    exam_type: str,
    name: str,
    publisher: str,
    exam_date: date,
    sections: dict[str, tuple[int, int, int]],
) -> None:
    catalog = section_catalog(exam_type)

    # Bölüm kodları ve soru sayıları doğrulanır; yanlış veri sessizce kaydedilmez.
    for code, (c, w, b) in sections.items():
        if code not in catalog:
            raise SystemExit(
                f"'{code}' {exam_type} bölümü değil. Geçerli kodlar: {', '.join(catalog)}"
            )
        total = catalog[code][1]
        if c + w + b > total:
            raise SystemExit(
                f"'{code}': {c}+{w}+{b}={c + w + b} soru, bölümün toplamı {total}'i aşıyor."
            )

    async with tenant_session(tenant_id=None) as db:
        tenant = (await db.execute(select(Tenant).where(Tenant.code == tenant_code))).scalars().first()
        if not tenant:
            raise SystemExit(f"{tenant_code} kodlu okul bulunamadı.")

        if student_username:
            user = (
                await db.execute(
                    select(User).where(User.tenant_id == tenant.id, User.username == student_username)
                )
            ).scalars().first()
            if not user:
                raise SystemExit(f"'{student_username}' kullanıcısı {tenant_code} içinde bulunamadı.")
            profile = (
                await db.execute(select(StudentProfile).where(StudentProfile.user_id == user.id))
            ).scalars().first()
        else:
            profile = (
                await db.execute(
                    select(StudentProfile).where(StudentProfile.tenant_id == tenant.id)
                )
            ).scalars().first()
            if not profile:
                raise SystemExit("Okulda öğrenci yok.")
            user = (await db.execute(select(User).where(User.id == profile.user_id))).scalars().first()

        branch = None
        if profile and profile.branch_id:
            branch = (await db.execute(select(Branch).where(Branch.id == profile.branch_id))).scalars().first()

        # Aynı isimli deneme varsa yeniden eklenmez.
        dup = (
            await db.execute(
                select(TrialExam).where(
                    TrialExam.tenant_id == tenant.id,
                    TrialExam.name == name,
                    TrialExam.exam_type == exam_type,
                )
            )
        ).scalars().first()
        if dup:
            raise SystemExit(f"'{name}' adlı {exam_type} denemesi zaten var. Farklı bir --name verin.")

        country_total = RNG.randint(190_000, 235_000)
        trial = TrialExam(
            tenant_id=tenant.id,
            name=name,
            exam_type=exam_type,
            publisher=publisher,
            exam_date=exam_date,
            academic_year="2026-2027",
            participant_count_country=country_total,
        )
        db.add(trial)
        await db.flush()

        result = TrialExamResult(
            tenant_id=tenant.id,
            trial_exam_id=trial.id,
            student_user_id=user.id,
            branch_id=branch.id if branch else None,
        )
        db.add(result)
        await db.flush()

        total_net = 0.0
        max_total = 0
        for code, (section_name, q_total) in catalog.items():
            c, w, b = sections.get(code, (0, 0, 0))
            net = round(c - w / 4, 2)
            total_net += net
            max_total += q_total

            db.add(TrialExamSectionResult(
                tenant_id=tenant.id,
                result_id=result.id,
                section_code=code,
                section_name=section_name,
                total_questions=q_total,
                correct_count=c,
                wrong_count=w,
                blank_count=b,
                class_avg_net=round(max(0.0, net - RNG.uniform(1.0, 5.0)), 2),
            ))

            # Kazanım dağılımı: bölümün doğru/yanlış/boşları konulara paylaştırılır.
            pool = TOPIC_POOL.get(code, [])
            if not pool:
                continue
            rem_c, rem_w, rem_b = c, w, b
            for idx, (topic_name, outcome_code, outcome_desc) in enumerate(pool):
                last = idx == len(pool) - 1
                if last:
                    tc, tw, tb = rem_c, rem_w, rem_b
                else:
                    share = 1 / (len(pool) - idx)
                    tc = min(rem_c, RNG.randint(0, max(0, round(rem_c * share * 1.6))))
                    tw = min(rem_w, RNG.randint(0, max(0, round(rem_w * share * 1.6))))
                    tb = min(rem_b, RNG.randint(0, max(0, round(rem_b * share * 1.6))))
                rem_c, rem_w, rem_b = rem_c - tc, rem_w - tw, rem_b - tb
                if tc + tw + tb == 0:
                    continue
                db.add(TrialExamTopicStat(
                    tenant_id=tenant.id,
                    result_id=result.id,
                    section_code=code,
                    section_name=section_name,
                    topic_name=topic_name,
                    outcome_code=outcome_code,
                    outcome_description=outcome_desc,
                    total_questions=tc + tw + tb,
                    correct_count=tc,
                    wrong_count=tw,
                    blank_count=tb,
                ))

        result.total_net = round(total_net, 2)
        result.score = round(100 + total_net * 3.1, 2)

        # Sıralamalar net oranından türetilir (gerçek sistemde yayından gelir).
        ratio = max(0.004, min(0.9, 1 - (total_net / max_total)))
        result.rank_country = max(1, int(country_total * ratio * 0.45))
        result.rank_country_total = country_total
        result.rank_province = max(1, int(result.rank_country * 0.09))
        result.rank_province_total = int(country_total * 0.11)
        result.rank_district = max(1, int(result.rank_country * 0.011))
        result.rank_district_total = int(country_total * 0.013)
        result.rank_school = max(1, RNG.randint(1, 12))
        result.rank_school_total = 140
        result.rank_class = max(1, RNG.randint(1, 5))
        result.rank_class_total = 9

        print(
            f"[ok] {exam_type} '{name}' eklendi — {user.full_name} ({branch.name if branch else '—'})\n"
            f"     net={result.total_net}  puan={result.score}  "
            f"TR {result.rank_country:,}/{country_total:,}".replace(",", ".")
        )


def main() -> None:
    p = argparse.ArgumentParser(description="OLTVIA — örnek deneme sonucu ekler.")
    p.add_argument("--tenant", default="IST-101", help="Okul kodu (varsayılan: IST-101)")
    p.add_argument("--student", default=None, help="Öğrenci kullanıcı adı (varsayılan: okulun ilk öğrencisi)")
    p.add_argument("--type", dest="exam_type", default="TYT", choices=["TYT", "AYT"])
    p.add_argument("--name", default="TYT Deneme 7 (Örnek)")
    p.add_argument("--publisher", default="Palme Yayınları")
    p.add_argument("--date", dest="exam_date", default="2027-02-08", help="YYYY-AA-GG")
    p.add_argument("--section", action="append", default=[], metavar="KOD=D/Y/B",
                   help="Bölüm sonucu, ör. turkce=34/4/2 (birden çok kez verilebilir)")
    args = p.parse_args()

    sections = dict(parse_section(s) for s in args.section) if args.section else dict(DEFAULT_SECTIONS)
    if not args.section and args.exam_type == "AYT":
        raise SystemExit("AYT için --section vermelisiniz (varsayılan bölümler TYT'ye göredir).")

    try:
        exam_date = datetime.strptime(args.exam_date, "%Y-%m-%d").date()
    except ValueError:
        raise SystemExit(f"Geçersiz tarih: {args.exam_date!r} (beklenen YYYY-AA-GG)")

    asyncio.run(add_trial_exam(
        tenant_code=args.tenant,
        student_username=args.student,
        exam_type=args.exam_type,
        name=args.name,
        publisher=args.publisher,
        exam_date=exam_date,
        sections=sections,
    ))


if __name__ == "__main__":
    main()
