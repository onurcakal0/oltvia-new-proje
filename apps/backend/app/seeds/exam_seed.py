"""
OLTVIA — Sınav Sonuçları Demo Verisi.

Çalıştırma (apps/backend içinde):
    venv/bin/python -m app.seeds.exam_seed

Üretilenler (IST-101 / 12-A için):
* 8 ders x 2 dönem x (2 yazılı + 2 performans) okul sınavı ve şubedeki tüm
  öğrencilerin notları — sınıf ortalaması gerçek veriden hesaplansın diye
  şubede öğrenci azsa sanal sınıf arkadaşları da eklenir.
* 6 TYT + 4 AYT denemesi; ders bazlı doğru/yanlış/boş, beş kademeli sıralama
  ve konu-kazanım bazlı yanlış dökümü.

Veri deterministiktir (sabit tohum), böylece her çalıştırmada aynı sonuç çıkar.
"""

from __future__ import annotations

import asyncio
import random
import uuid
from datetime import date, timedelta

from sqlalchemy import delete, select

from app.core.database import tenant_session
from app.models.branch import Branch
from app.models.exam_records import (
    EXAM_TYPE_PERFORMANCE,
    EXAM_TYPE_WRITTEN,
    SchoolExam,
    SchoolExamResult,
    TrialExam,
    TrialExamResult,
    TrialExamSectionResult,
    TrialExamTopicStat,
    AYT_SECTIONS,
    TYT_SECTIONS,
)
from app.models.tenant import Tenant
from app.models.user import StudentProfile, User

RNG = random.Random(20262027)
ACADEMIC_YEAR = "2026-2027"

#: 12. sınıf sayısal şubesinin dersleri ve öğrencinin o derse yatkınlığı (ortalama puan).
SUBJECTS: list[tuple[str, int]] = [
    ("Türk Dili ve Edebiyatı", 78),
    ("İleri Matematik", 92),
    ("Geometri", 85),
    ("Fizik", 88),
    ("Kimya", 74),
    ("Biyoloji", 69),
    ("İngilizce", 81),
    ("Tarih", 72),
]

#: Konu/kazanım havuzu — deneme analizinde kazanım bazlı yanlış dökümü için.
TOPIC_POOL: dict[str, list[tuple[str, str, str]]] = {
    "turkce": [
        ("Sözcükte Anlam", "TR.12.1.1", "Bağlamdan hareketle sözcük ve söz öbeklerinin anlamını belirler."),
        ("Cümlede Anlam", "TR.12.1.4", "Cümleler arası anlam ilişkilerini çözümler."),
        ("Paragrafta Anlam", "TR.12.1.7", "Paragrafın ana düşüncesini ve yardımcı düşüncelerini ayırt eder."),
        ("Dil Bilgisi — Fiilimsi", "TR.12.2.3", "Fiilimsileri işlevleriyle birlikte tanır."),
        ("Anlatım Bozukluğu", "TR.12.2.9", "Cümledeki anlatım bozukluklarını saptar ve düzeltir."),
    ],
    "matematik": [
        ("Problemler", "MAT.12.1.2", "Gerçek yaşam durumlarını denklemle modelleyip çözer."),
        ("Fonksiyonlar", "MAT.12.2.1", "Fonksiyon kavramını ve türlerini çözümler."),
        ("Türev", "MAT.12.4.3", "Türevi kullanarak maksimum-minimum problemlerini çözer."),
        ("İntegral", "MAT.12.5.2", "Belirli integral ile alan hesabı yapar."),
        ("Olasılık", "MAT.12.3.4", "Koşullu olasılığı hesaplar."),
        ("Logaritma", "MAT.12.2.6", "Logaritmik denklem ve eşitsizlikleri çözer."),
    ],
    "fen": [
        ("Kuvvet ve Hareket", "FIZ.12.1.2", "Newton yasalarını problem çözümünde uygular."),
        ("Elektrik ve Manyetizma", "FIZ.12.3.1", "Manyetik alanın etkilerini açıklar."),
        ("Kimyasal Tepkimeler", "KIM.12.2.4", "Tepkime hızını etkileyen faktörleri yorumlar."),
        ("Hücre Bölünmesi", "BIY.12.1.1", "Mitoz ve mayozu karşılaştırır."),
    ],
    "sosyal": [
        ("İnkılap Tarihi", "TAR.12.2.1", "Kurtuluş Savaşı'nın hazırlık dönemini açıklar."),
        ("Coğrafi Konum", "COG.12.1.3", "Türkiye'nin jeopolitik konumunu değerlendirir."),
        ("Felsefe — Bilgi Felsefesi", "FEL.12.1.2", "Bilginin kaynağına dair görüşleri karşılaştırır."),
    ],
    "fizik": [
        ("Çembersel Hareket", "FIZ.12.1.5", "Düzgün çembersel harekette merkezcil kuvveti hesaplar."),
        ("Basit Harmonik Hareket", "FIZ.12.1.8", "Basit harmonik hareketin periyodunu hesaplar."),
        ("Dalga Mekaniği", "FIZ.12.2.3", "Girişim ve kırınım olaylarını açıklar."),
        ("Modern Fizik", "FIZ.12.4.1", "Fotoelektrik olayı yorumlar."),
    ],
    "kimya": [
        ("Kimyasal Denge", "KIM.12.1.3", "Denge sabitini hesaplar ve yorumlar."),
        ("Asit-Baz", "KIM.12.2.1", "pH ve pOH hesaplamaları yapar."),
        ("Organik Kimya", "KIM.12.4.2", "Fonksiyonel grupları tanır ve adlandırır."),
    ],
    "biyoloji": [
        ("Kalıtım", "BIY.12.2.2", "Mendel yasalarını problem çözümünde kullanır."),
        ("Ekosistem Ekolojisi", "BIY.12.3.1", "Madde döngülerini açıklar."),
        ("Bitki Biyolojisi", "BIY.12.4.3", "Bitkilerde taşıma mekanizmalarını açıklar."),
    ],
    "edebiyat": [
        ("Cumhuriyet Dönemi Şiiri", "EDB.12.3.2", "Dönem şiirinin özelliklerini metinden hareketle belirler."),
        ("Roman", "EDB.12.4.1", "Romanın yapı unsurlarını çözümler."),
        ("Edebi Akımlar", "EDB.12.2.5", "Edebi akımların metne yansımasını açıklar."),
    ],
    "tarih1": [
        ("İlk Türk Devletleri", "TAR.12.1.2", "İlk Türk devletlerinin kültürel özelliklerini açıklar."),
        ("Osmanlı Kuruluş", "TAR.12.2.4", "Osmanlı'nın kuruluş dinamiklerini değerlendirir."),
    ],
    "cografya1": [
        ("Nüfus ve Yerleşme", "COG.12.2.2", "Nüfus piramitlerini yorumlar."),
        ("Ekonomik Faaliyetler", "COG.12.3.1", "Ekonomik faaliyet türlerini sınıflandırır."),
    ],
}

#: Sanal sınıf arkadaşları — sınıf ortalamasının gerçek veriden çıkması için.
VIRTUAL_CLASSMATES = [
    ("Zeynep Arslan", "20260002"), ("Mert Doğan", "20260003"),
    ("Elif Şahin", "20260004"), ("Kaan Yıldız", "20260005"),
    ("Defne Korkmaz", "20260006"), ("Ege Tunç", "20260007"),
    ("İrem Aydın", "20260008"), ("Barış Çelik", "20260009"),
]


def _score_around(center: int, spread: int = 10) -> float:
    """Merkez etrafında 0-100 aralığında bir puan üretir."""
    return float(max(25, min(100, round(RNG.gauss(center, spread)))))


async def seed_exam_data(tenant_code: str = "IST-101") -> None:
    async with tenant_session(tenant_id=None) as db:
        tenant = (
            await db.execute(select(Tenant).where(Tenant.code == tenant_code))
        ).scalars().first()
        if not tenant:
            print(f"[seed] {tenant_code} bulunamadı, atlanıyor.")
            return

        branch = (
            await db.execute(select(Branch).where(Branch.tenant_id == tenant.id))
        ).scalars().first()
        if not branch:
            print("[seed] Şube yok, atlanıyor.")
            return

        # Hedef öğrenci: her makinede aynı deterministik sonuç için öncelik ortak demo öğrenci 'arda'.
        real_profiles = (
            await db.execute(
                select(StudentProfile).where(
                    StudentProfile.tenant_id == tenant.id,
                    StudentProfile.branch_id == branch.id,
                )
            )
        ).scalars().all()
        if not real_profiles:
            print("[seed] Şubede öğrenci yok, atlanıyor.")
            return
        virtual_numbers = {num for _, num in VIRTUAL_CLASSMATES}
        real_student_ids = [
            p.user_id for p in real_profiles if p.student_number not in virtual_numbers
        ] or [real_profiles[0].user_id]

        arda_user = (
            await db.execute(
                select(User).where(
                    User.tenant_id == tenant.id,
                    User.role == "student",
                    User.username == "arda",
                )
            )
        ).scalars().first()
        if arda_user and arda_user.id in real_student_ids:
            target_user_id = arda_user.id
        else:
            target_user_id = real_student_ids[0]
        other_real_ids = [uid for uid in real_student_ids if uid != target_user_id]

        # ---------------------------------------------------------- temizlik
        # Seed tekrar çalıştırılabilir olmalı (SQLite'ta cascade kapalı olabileceğinden alt tabloları da temizle).
        await db.execute(delete(TrialExamTopicStat).where(TrialExamTopicStat.tenant_id == tenant.id))
        await db.execute(delete(TrialExamSectionResult).where(TrialExamSectionResult.tenant_id == tenant.id))
        await db.execute(delete(TrialExamResult).where(TrialExamResult.tenant_id == tenant.id))
        await db.execute(delete(SchoolExamResult).where(SchoolExamResult.tenant_id == tenant.id))
        await db.execute(delete(TrialExam).where(TrialExam.tenant_id == tenant.id))
        await db.execute(delete(SchoolExam).where(SchoolExam.tenant_id == tenant.id))
        await db.flush()

        # ---------------------------------------------------------- sanal sınıf arkadaşları
        classmate_ids: list[uuid.UUID] = []
        for full_name, number in VIRTUAL_CLASSMATES:
            existing = (
                await db.execute(
                    select(StudentProfile).where(
                        StudentProfile.tenant_id == tenant.id,
                        StudentProfile.student_number == number,
                    )
                )
            ).scalars().first()
            if existing:
                classmate_ids.append(existing.user_id)
                continue

            u = User(
                tenant_id=tenant.id,
                role="student",
                full_name=full_name,
                username=number,
                email=f"{number}@{tenant.subdomain}.oltvia.com",
                # Demo sınıf arkadaşları giriş yapmaz; kullanılamaz bir hash atanır.
                hashed_password="!",
                is_active=True,
            )
            db.add(u)
            await db.flush()
            db.add(StudentProfile(
                tenant_id=tenant.id, user_id=u.id, student_number=number,
                grade_level=12, branch_id=branch.id,
            ))
            classmate_ids.append(u.id)
        await db.flush()

        other_real_set = set(other_real_ids)
        extra_rng = random.Random(20262028)
        all_student_ids = list(dict.fromkeys([target_user_id] + classmate_ids + other_real_ids))

        # ---------------------------------------------------------- okul sınavları
        exam_count = 0
        base = date(2026, 10, 15)
        for term in (1, 2):
            for subject_name, center in SUBJECTS:
                for exam_type, count in ((EXAM_TYPE_WRITTEN, 2), (EXAM_TYPE_PERFORMANCE, 2)):
                    for seq in range(1, count + 1):
                        offset = (term - 1) * 120 + (seq - 1) * 35 + (0 if exam_type == EXAM_TYPE_WRITTEN else 18)
                        exam = SchoolExam(
                            tenant_id=tenant.id,
                            branch_id=branch.id,
                            subject_name=subject_name,
                            academic_year=ACADEMIC_YEAR,
                            term=term,
                            exam_type=exam_type,
                            sequence=seq,
                            title=f"{subject_name} {term}. Dönem {seq}. "
                                  f"{'Yazılı' if exam_type == EXAM_TYPE_WRITTEN else 'Performans'}",
                            exam_date=base + timedelta(days=offset),
                            max_score=100,
                        )
                        db.add(exam)
                        await db.flush()
                        exam_count += 1

                        for sid in all_student_ids:
                            # Hedef öğrenci dersin merkez puanı civarında; diğerleri daha geniş dağılır.
                            if sid == target_user_id:
                                score = _score_around(center, 6)
                            elif sid in other_real_set:
                                score = max(35.0, min(100.0, round(extra_rng.gauss(center - 6, 12) * 2) / 2))
                            else:
                                score = _score_around(center - 8, 14)
                            db.add(SchoolExamResult(
                                tenant_id=tenant.id,
                                exam_id=exam.id,
                                student_user_id=sid,
                                score=score,
                            ))

        # ---------------------------------------------------------- denemeler
        publishers = ["3D Yayınları", "Bilgi Sarmal", "Limit Yayınları", "Apotemi", "Karekök", "345 Yayınları"]
        trial_count = 0

        for exam_type, how_many, sections_catalog in (
            ("TYT", 6, TYT_SECTIONS),
            ("AYT", 4, AYT_SECTIONS),
        ):
            # Öğrencinin zaman içinde gelişmesi için yetenek katsayısı artar.
            for i in range(how_many):
                skill = 0.52 + i * 0.045  # %52 -> %75 bandı
                exam_date = date(2026, 10, 5) + timedelta(days=21 * i + (7 if exam_type == "AYT" else 0))
                trial = TrialExam(
                    tenant_id=tenant.id,
                    name=f"{exam_type} Deneme {i + 1}",
                    exam_type=exam_type,
                    publisher=publishers[i % len(publishers)],
                    exam_date=exam_date,
                    academic_year=ACADEMIC_YEAR,
                    participant_count_country=RNG.randint(180_000, 240_000),
                )
                db.add(trial)
                await db.flush()
                trial_count += 1

                result = TrialExamResult(
                    tenant_id=tenant.id,
                    trial_exam_id=trial.id,
                    student_user_id=target_user_id,
                    branch_id=branch.id,
                )
                db.add(result)
                await db.flush()

                total_net = 0.0
                for code, (name, q_total) in sections_catalog.items():
                    correct = max(0, min(q_total, round(q_total * RNG.gauss(skill, 0.09))))
                    remaining = q_total - correct
                    wrong = RNG.randint(0, max(0, round(remaining * 0.65)))
                    blank = remaining - wrong
                    net = round(correct - wrong / 4, 2)
                    total_net += net

                    db.add(TrialExamSectionResult(
                        tenant_id=tenant.id,
                        result_id=result.id,
                        section_code=code,
                        section_name=name,
                        total_questions=q_total,
                        correct_count=correct,
                        wrong_count=wrong,
                        blank_count=blank,
                        # Sınıf ortalaması öğrencinin biraz altında.
                        class_avg_net=round(max(0.0, net - RNG.uniform(0.5, 5.0)), 2),
                    ))

                    # Kazanım bazlı dağılım: bölümün yanlış/boşları konulara serpiştirilir.
                    pool = TOPIC_POOL.get(code, [])
                    if pool:
                        rem_c, rem_w, rem_b = correct, wrong, blank
                        for idx, (topic_name, outcome_code, outcome_desc) in enumerate(pool):
                            last = idx == len(pool) - 1
                            if last:
                                c, w, b = rem_c, rem_w, rem_b
                            else:
                                share = 1 / (len(pool) - idx)
                                c = RNG.randint(0, max(0, round(rem_c * share * 1.6)))
                                w = RNG.randint(0, max(0, round(rem_w * share * 1.6)))
                                b = RNG.randint(0, max(0, round(rem_b * share * 1.6)))
                                c, w, b = min(c, rem_c), min(w, rem_w), min(b, rem_b)
                            rem_c, rem_w, rem_b = rem_c - c, rem_w - w, rem_b - b
                            if c + w + b == 0:
                                continue
                            db.add(TrialExamTopicStat(
                                tenant_id=tenant.id,
                                result_id=result.id,
                                section_code=code,
                                section_name=name,
                                topic_name=topic_name,
                                outcome_code=outcome_code,
                                outcome_description=outcome_desc,
                                total_questions=c + w + b,
                                correct_count=c,
                                wrong_count=w,
                                blank_count=b,
                            ))

                result.total_net = round(total_net, 2)
                # Ham puan: 100 taban + net * katsayı (ÖSYM mantığına yakın gösterim).
                result.score = round(100 + total_net * 3.1, 2)

                # Sıralamalar: net arttıkça sıra iyileşir.
                country_total = trial.participant_count_country or 200_000
                ratio = max(0.004, min(0.9, 1 - (total_net / (sum(q for _, q in sections_catalog.values())))))
                result.rank_country = max(1, int(country_total * ratio * 0.45))
                result.rank_country_total = country_total
                result.rank_province = max(1, int(result.rank_country * 0.09))
                result.rank_province_total = int(country_total * 0.11)
                result.rank_district = max(1, int(result.rank_country * 0.011))
                result.rank_district_total = int(country_total * 0.013)
                result.rank_school = max(1, int(RNG.uniform(1, 18)))
                result.rank_school_total = 140
                result.rank_class = max(1, int(RNG.uniform(1, 6)))
                result.rank_class_total = len(all_student_ids)

        print(f"[seed] {tenant_code}: {exam_count} okul sınavı, {trial_count} deneme, "
              f"{len(all_student_ids)} öğrenci.")


if __name__ == "__main__":
    asyncio.run(seed_exam_data())
