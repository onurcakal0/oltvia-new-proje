"""
OLTVIA — Demo Ortamı Kurulumu (tek komut).

NEDEN VAR:
`oltvia.db` .gitignore'da olduğu için depoyu klonlayan kimsede veri yok.
Uygulama açılışta yalnızca boş tabloları oluşturuyordu; dolayısıyla her
geliştirici kendi kullanıcısını elle yaratmak zorunda kalıyor ve ekip farklı
giriş bilgileriyle çalışıyordu. Bu dosya, herkesin aynı hesaplarla aynı veriyi
görmesini sağlar.

KULLANIM (apps/backend içinde):
    venv/bin/python -m app.seeds.demo_seed            # kur / eksikleri tamamla
    venv/bin/python -m app.seeds.demo_seed --reset    # mevcut demo veriyi silip yeniden kur
    venv/bin/python -m app.seeds.demo_seed --print    # yalnızca giriş bilgilerini yazdır

Komut IDEMPOTENT'tir: tekrar çalıştırmak kayıtları çoğaltmaz, eksikleri tamamlar.
Geliştirme ortamında veritabanı boşsa uygulama açılışta bunu kendisi çağırır
(bkz. app/main.py lifespan).

GÜVENLİK: Buradaki parolalar yalnızca yerel demo içindir. Üretimde bu komut
çalıştırılmaz; `settings.is_production` true iken hata verir.
"""

from __future__ import annotations

import argparse
import asyncio
import uuid
from datetime import UTC, date, datetime, timedelta

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import tenant_session
from app.core.security import hash_password, verify_password
from app.models.branch import Branch, BranchTeacherAssignment
from app.models.tenant import Tenant
from app.models.time import LessonTimeSlot, SchoolTimeConfig
from app.models.student_records import StudentGoal
from app.models.teacher_records import BranchSchedule, TaskAssignment, TaskSubmission
from app.models.user import (
    ParentProfile,
    ParentStudentLink,
    StudentProfile,
    TeacherProfile,
    User,
)
from app.seeds.global_seed import seed_global_data

ACADEMIC_YEAR = "2026-2027"
BRANCH_YEAR = "2024-2025"

# ---------------------------------------------------------------------------
# Demo hesaplar — TEK DOĞRULUK KAYNAĞI.
# Giriş bilgilerini değiştirmek isteyen yalnızca burayı düzenler.
# ---------------------------------------------------------------------------
DEMO_PASSWORD = "oltvia2026"
ADMIN_PASSWORD = "admin123"

SUPERADMIN = {
    "username": "admin",
    "email": "superadmin@oltvia.com",
    "full_name": "Sistem Süper Yöneticisi",
    "password": ADMIN_PASSWORD,
}

TENANTS = [
    {
        "code": "IST-101",
        "name": "İstanbul OLTVIA Koleji",
        "subdomain": "istanbul",
        "domain": "istanbul.oltvia.com",
        "license_type": "ozel_okul",
        "max_students": 500,
    },
    {
        "code": "ANK-102",
        "name": "Ankara Fen Lisesi",
        "subdomain": "ankarafen",
        "domain": None,
        "license_type": "devlet_okulu",
        "max_students": 750,
    },
]

#: IST-101 kullanıcıları. Giriş: okul kodu + kullanıcı adı (veya e-posta/numara) + parola.
IST_USERS = [
    {
        "role": "school_admin", "username": "okuladmin", "password": ADMIN_PASSWORD,
        "full_name": "Ahmet Okul Müdürü", "email": "admin@istanbul.oltvia.com",
    },
    {
        "role": "teacher", "username": "burak.aksoy", "password": DEMO_PASSWORD,
        "full_name": "Burak Aksoy", "email": "burak.aksoy@istanbul.oltvia.com",
        "phone_number": "05321112233",
        "teacher": {"branch_name": "Matematik", "title": "Matematik Zümre Başkanı"},
    },
    {
        "role": "student", "username": "arda", "password": DEMO_PASSWORD,
        "full_name": "Arda Yılmaz", "email": "arda.yilmaz@istanbul.oltvia.com",
        "phone_number": "05441112233",
        "student": {
            "student_number": "1094", "grade_level": 12, "target_major": "YKS Sayısal",
            "current_level": "B2", "streak_count": 5, "xp_total": 1500,
            "net_goals": {"tyt_net": 105.0, "ayt_net": 70.0},
        },
    },
    {
        "role": "parent", "username": "mehmet.yilmaz", "password": DEMO_PASSWORD,
        "full_name": "Mehmet Yılmaz", "email": "mehmet.yilmaz@gmail.com",
        "phone_number": "05551234567",
        "parent": {"occupation": "Mühendis", "child_username": "arda", "relationship_type": "baba"},
    },
]

ANK_USERS = [
    {
        "role": "school_admin", "username": "mudur", "password": ADMIN_PASSWORD,
        "full_name": "Mehmet Kaya", "email": "mudur@ankarafen.k12.tr",
    },
]

#: Öğretmen panelindeki "Risk Altındaki Öğrenciler" listesinin gerçek hesapları:
#: (ad, kullanıcı adı / numara, şube, sınıf). Öğretmenin mesajı ve etüt daveti bunlara ulaşır.
RISK_STUDENTS = [
    ("Elif Demir", "20260101", "12-A", 12),
    ("Kerem Yıldız", "20260102", "11-C", 11),
    ("Zeynep Arslan", "20260103", "10-B", 10),
    ("Mert Özkan", "20260104", "9-A", 9),
]

#: 12-A şubesinin haftalık ders programı. gün (1=Pzt .. 7=Paz) -> slot -> ders.
WEEKLY_SCHEDULE: dict[int, dict[int, str]] = {
    1: {1: "İleri Matematik (Analiz)", 2: "İleri Matematik", 3: "Fizik", 4: "Fizik",
        5: "Kimya", 6: "Kimya", 7: "Biyoloji", 8: "Biyoloji", 9: "Rehberlik & YKS Planlama"},
    2: {1: "Türk Dili ve Edebiyatı", 2: "Türk Dili ve Edebiyatı", 3: "İleri Matematik",
        4: "İleri Matematik", 5: "Geometri", 6: "Geometri", 7: "İngilizce", 8: "İngilizce",
        9: "Soru Çözüm & Bireysel Etüt"},
    3: {1: "Fizik", 2: "Fizik", 3: "Kimya", 4: "Kimya", 5: "İleri Matematik",
        6: "İleri Matematik", 7: "Türk Dili ve Edebiyatı", 8: "Türk Dili ve Edebiyatı",
        9: "Matematik Soru Kampı"},
    4: {1: "Biyoloji", 2: "Biyoloji", 3: "Geometri", 4: "Geometri", 5: "T.C. İnkılap Tarihi",
        6: "Felsefe & Din Kültürü", 7: "Fizik Soru Çözümü", 8: "Kimya Soru Çözümü",
        9: "TYT Fen Bilimleri Denemesi"},
    5: {1: "İleri Matematik", 2: "İleri Matematik", 3: "Fizik", 4: "Kimya", 5: "Biyoloji",
        6: "Geometri", 7: "Türk Dili ve Edebiyatı", 8: "Beden Eğitimi & Müzik",
        9: "Haftalık Kapanış & Koçluk"},
    6: {1: "Türkiye Geneli YKS / AYT Deneme", 2: "Türkiye Geneli YKS / AYT Deneme",
        3: "Türkiye Geneli YKS / AYT Deneme", 4: "Türkiye Geneli YKS / AYT Deneme",
        5: "Deneme Sınavı Soru Çözümü & Analiz", 6: "Deneme Sınavı Soru Çözümü & Analiz",
        7: "Matematik & Geometri Ofisi", 8: "Fen Bilimleri Soru Ofisi",
        9: "Bireysel Çalışma & Soru Çözümü"},
    7: {1: "Bireysel Paragraf & Problem Saati", 2: "Bireysel Paragraf & Problem Saati",
        3: "Eksik Konu Tekrarı & Video Analiz", 4: "Eksik Konu Tekrarı & Video Analiz",
        5: "Haftalık Hedef Kontrolü & Değerlendirme", 6: "MEB Kazanım Testleri Çözümü",
        7: "Gelecek Hafta Ders Ön Hazırlığı", 8: "Serbest Okuma & Dinlenme",
        9: "Yeni Hafta Zaman Çizelgesi Planlaması"},
}

#: 12-A ders saatleri (slot, başlangıç, bitiş).
LESSON_SLOTS = [
    (1, "09:00", "09:45"), (2, "10:00", "10:45"), (3, "11:00", "11:45"),
    (4, "12:00", "12:45"), (5, "13:30", "14:15"), (6, "14:30", "15:15"),
    (7, "15:30", "16:15"), (8, "16:30", "17:15"), (9, "17:30", "18:15"),
]


def _time(hhmm: str):
    from datetime import time as _t
    h, m = hhmm.split(":")
    return _t(int(h), int(m))


# ---------------------------------------------------------------------------


async def _get_or_create_tenant(db: AsyncSession, spec: dict) -> Tenant:
    t = (await db.execute(select(Tenant).where(Tenant.code == spec["code"]))).scalars().first()
    if t:
        return t
    t = Tenant(
        name=spec["name"], code=spec["code"], subdomain=spec["subdomain"],
        domain=spec["domain"], license_type=spec["license_type"],
        max_students=spec["max_students"], is_active=True,
    )
    db.add(t)
    await db.flush()
    return t


async def _get_or_create_user(
    db: AsyncSession, tenant_id, spec: dict, changes: list[str] | None = None
) -> User:
    """
    Kullanıcıyı kullanıcı adına göre bulur; yoksa oluşturur, varsa parolasını
    bu dosyadaki kanonik değere sabitler.

    `changes` verilirse ne yapıldığı oraya yazılır; böylece açılışta hangi
    hesabın düzeltildiği kullanıcıya gösterilebilir.
    """
    q = select(User).where(User.username == spec["username"])
    q = q.where(User.tenant_id == tenant_id) if tenant_id else q.where(User.tenant_id.is_(None))
    u = (await db.execute(q)).scalars().first()

    if u:
        # Parola demo değerinden sapmışsa geri getir: ekip aynı bilgilerle girsin.
        if not verify_password(spec["password"], u.hashed_password):
            u.hashed_password = hash_password(spec["password"])
            if changes is not None:
                changes.append(f"{spec['username']} (parola ortak değere sıfırlandı)")
        if not u.is_active and changes is not None:
            changes.append(f"{spec['username']} (hesap yeniden etkinleştirildi)")
        u.is_active = True
        return u

    if changes is not None:
        changes.append(f"{spec['username']} (oluşturuldu)")

    u = User(
        tenant_id=tenant_id,
        role=spec["role"],
        username=spec["username"],
        email=spec["email"],
        full_name=spec["full_name"],
        phone_number=spec.get("phone_number"),
        hashed_password=hash_password(spec["password"]),
        is_active=True,
        is_verified=True,
    )
    db.add(u)
    await db.flush()
    return u


async def seed_risk_students(db: AsyncSession, tenant_id, teacher_id) -> int:
    """Risk listesindeki öğrencileri, şubelerini ve öğretmenin bu şubelere atamasını tamamlar."""
    added = 0
    for full_name, number, branch_name, grade in RISK_STUDENTS:
        branch = await db.scalar(select(Branch).where(Branch.tenant_id == tenant_id, Branch.name == branch_name))
        if branch is None:
            branch = Branch(
                tenant_id=tenant_id, name=branch_name, grade_level=grade,
                academic_year=BRANCH_YEAR, classroom_capacity=30,
            )
            db.add(branch)
            await db.flush()
        assigned = await db.scalar(
            select(BranchTeacherAssignment.id).where(
                BranchTeacherAssignment.branch_id == branch.id,
                BranchTeacherAssignment.teacher_user_id == teacher_id,
            )
        )
        if not assigned:
            db.add(BranchTeacherAssignment(tenant_id=tenant_id, branch_id=branch.id, teacher_user_id=teacher_id))
        exists = await db.scalar(select(User.id).where(User.tenant_id == tenant_id, User.username == number))
        if exists:
            continue
        tr_map = str.maketrans("çğıİöşüÇĞÖŞÜ", "cgiiosucgosu")
        slug = ".".join(full_name.translate(tr_map).lower().split())
        candidate_email = f"{slug}@istanbul.oltvia.com"
        email_taken = await db.scalar(select(User.id).where(User.email == candidate_email))
        if email_taken:
            candidate_email = f"{slug}2@istanbul.oltvia.com"
        user = User(
            tenant_id=tenant_id, role="student", username=number, full_name=full_name,
            email=candidate_email, hashed_password=hash_password(DEMO_PASSWORD),
            is_active=True, is_verified=True,
        )
        db.add(user)
        await db.flush()
        db.add(StudentProfile(
            tenant_id=tenant_id, user_id=user.id, student_number=number, grade_level=grade, branch_id=branch.id,
        ))
        added += 1
    await db.flush()
    return added


async def seed_demo_tasks(db: AsyncSession, tenant_id: uuid.UUID) -> None:
    """
    Demo okulda hiç görev/ödev yoksa 3 örnek ödev oluşturur.

    Yalnızca demo kurulumundan çağrılır. Uç noktalardan çağrılmamalıdır: ödevi
    olmayan gerçek bir okula, gerçek öğretmen adına sahte ödev ve puan yazar.
    """
    count = await db.scalar(
        select(func.count(TaskAssignment.id)).where(TaskAssignment.tenant_id == tenant_id)
    )
    if count and count > 0:
        return

    teacher = (
        await db.execute(
            select(User).where(
                User.tenant_id == tenant_id,
                User.role == "teacher",
                User.username == "burak.aksoy",
                User.is_active.is_(True),
            )
        )
    ).scalars().first() or (
        await db.execute(
            select(User).where(
                User.tenant_id == tenant_id,
                User.role == "teacher",
                User.is_active.is_(True),
            )
        )
    ).scalars().first()
    branch = (
        await db.execute(
            select(Branch)
            .where(Branch.tenant_id == tenant_id)
            .order_by(Branch.grade_level.desc(), Branch.name)
        )
    ).scalars().first()
    if not teacher or not branch:
        return

    branch_students = (
        await db.execute(
            select(User)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .where(
                User.tenant_id == tenant_id,
                User.role == "student",
                User.is_active.is_(True),
                StudentProfile.branch_id == branch.id,
            )
        )
    ).scalars().all()
    if not branch_students:
        return

    arda = next((s for s in branch_students if s.username == "arda"), branch_students[0])
    now = datetime.now(UTC)

    specs = [
        (
            "branch",
            None,
            "odev",
            "Matematik",
            "Türev Uygulamaları — 40 Soru Fasikülü",
            "Maksimum-minimum problemleri ve teğet denklemi testlerini çözüp yanlış soruların numaralarını teslim notuna yazın.",
            "high",
            60,
            now + timedelta(days=2),
            branch_students,
        ),
        (
            "student",
            arda.id,
            "tekrar_testi",
            "Matematik",
            "Bireysel Görev: Problemler — Hız Telafi Testi",
            "Son denemede süre kaybı yaşanan hareket ve işçi problemlerinden 20 soruluk zamanlı tekrar.",
            "critical",
            35,
            now + timedelta(days=1),
            [arda],
        ),
        (
            "branch",
            None,
            "odev",
            "Fizik",
            "Dalga Mekaniği — Kırınım & Girişim Çalışma Kağıdı",
            "Su dalgalarında girişim ve çift yarıkta kırınım özet sorularını tamamlayın.",
            "normal",
            45,
            now + timedelta(days=4),
            branch_students,
        ),
    ]

    for idx, (scope, target_sid, ttype, subj, title, desc_txt, prio, est, due, recipients) in enumerate(specs):
        ta = TaskAssignment(
            tenant_id=tenant_id,
            teacher_user_id=teacher.id,
            teacher_name=teacher.full_name,
            target_scope=scope,
            branch_id=branch.id if scope == "branch" else None,
            branch_name=branch.name,
            target_student_id=target_sid,
            task_type=ttype,
            subject_name=subj,
            title=title,
            description=desc_txt,
            priority=prio,
            estimated_min=est,
            due_date=due,
        )
        db.add(ta)
        await db.flush()
        for st in recipients:
            st_status = "pending"
            st_note = None
            st_sub_at = None
            st_score = None
            st_fb = None
            st_graded_at = None
            if idx == 2 and st.id == arda.id:
                st_status = "graded"
                st_note = "Tüm sorular çözüldü, 2 soru üzerinde tekrar durdum."
                st_sub_at = now - timedelta(hours=6)
                st_score = 95.0
                st_fb = "Harika çalışma Arda, çözümlerin çok düzenli."
                st_graded_at = now - timedelta(hours=3)
            elif idx == 0 and st.id == arda.id:
                st_status = "in_progress"
            db.add(
                TaskSubmission(
                    tenant_id=tenant_id,
                    task_id=ta.id,
                    student_user_id=st.id,
                    status=st_status,
                    student_note=st_note,
                    submitted_at=st_sub_at,
                    score=st_score,
                    teacher_feedback=st_fb,
                    graded_at=st_graded_at,
                )
            )

    await db.flush()


async def seed_demo_data(db: AsyncSession, *, verbose: bool = True) -> dict:
    """Demo tenant'ları, kullanıcıları, şubeyi, ders saatlerini ve programı kurar."""
    if settings.is_production:
        raise RuntimeError("Demo verisi üretim ortamında kurulamaz.")

    def log(msg: str) -> None:
        if verbose:
            print(msg)

    # 1. Global şablonlar (izinler, dersler, MEB saat çizelgesi).
    await seed_global_data(db)
    log("  [1/6] Global şablonlar hazır.")

    # Hesaplarda yapılan düzeltmeler burada toplanır ve sonunda raporlanır.
    account_changes: list[str] = []

    # 2. Süperadmin (tenant'sız).
    await _get_or_create_user(db, None, {**SUPERADMIN, "role": "superadmin"}, account_changes)
    log("  [2/6] Süperadmin hazır.")

    # 3. Okullar.
    tenants = {}
    for spec in TENANTS:
        t = await _get_or_create_tenant(db, spec)
        tenants[spec["code"]] = t
    log(f"  [3/6] {len(tenants)} okul hazır.")

    ist = tenants["IST-101"]

    # 4. Şube + kullanıcılar + profiller.
    branch = (
        await db.execute(select(Branch).where(Branch.tenant_id == ist.id, Branch.name == "12-A"))
    ).scalars().first()
    if not branch:
        branch = Branch(
            tenant_id=ist.id, name="12-A", grade_level=12,
            academic_year=BRANCH_YEAR, classroom_capacity=30,
        )
        db.add(branch)
        await db.flush()

    created_users: dict[str, User] = {}
    for spec in IST_USERS:
        u = await _get_or_create_user(db, ist.id, spec, account_changes)
        created_users[spec["username"]] = u

        if "student" in spec:
            sp = (await db.execute(select(StudentProfile).where(StudentProfile.user_id == u.id))).scalars().first()
            if not sp:
                s = spec["student"]
                db.add(StudentProfile(
                    tenant_id=ist.id, user_id=u.id, student_number=s["student_number"],
                    grade_level=s["grade_level"], branch_id=branch.id,
                    target_major=s["target_major"], current_level=s["current_level"],
                    streak_count=s["streak_count"], xp_total=s["xp_total"],
                ))
            # Net hedefleri: öğrenci kendi hedefini belirlediyse dokunulmaz.
            for goal_type, target in spec["student"].get("net_goals", {}).items():
                exists = await db.scalar(
                    select(StudentGoal.id).where(
                        StudentGoal.student_user_id == u.id, StudentGoal.goal_type == goal_type
                    )
                )
                if not exists:
                    db.add(StudentGoal(
                        tenant_id=ist.id, student_user_id=u.id, goal_type=goal_type,
                        target_value=target, start_date=date(2026, 9, 14), end_date=date(2027, 6, 19),
                    ))
        if "teacher" in spec:
            tp = (await db.execute(select(TeacherProfile).where(TeacherProfile.user_id == u.id))).scalars().first()
            if not tp:
                db.add(TeacherProfile(
                    tenant_id=ist.id, user_id=u.id,
                    branch_name=spec["teacher"]["branch_name"], title=spec["teacher"]["title"],
                ))
        if "parent" in spec:
            pp = (await db.execute(select(ParentProfile).where(ParentProfile.user_id == u.id))).scalars().first()
            if not pp:
                db.add(ParentProfile(
                    tenant_id=ist.id, user_id=u.id, occupation=spec["parent"]["occupation"],
                ))

    for spec in ANK_USERS:
        await _get_or_create_user(db, tenants["ANK-102"].id, spec, account_changes)
    await db.flush()

    # Veli - öğrenci bağı.
    parent = created_users.get("mehmet.yilmaz")
    child = created_users.get("arda")
    if parent and child:
        link = (
            await db.execute(select(ParentStudentLink).where(
                ParentStudentLink.parent_user_id == parent.id,
                ParentStudentLink.student_user_id == child.id,
            ))
        ).scalars().first()
        if not link:
            db.add(ParentStudentLink(
                tenant_id=ist.id, parent_user_id=parent.id,
                student_user_id=child.id, relationship_type="baba",
            ))
    log(f"  [4/6] {len(IST_USERS) + len(ANK_USERS)} kullanıcı + profiller hazır.")

    # 5. Okulun ders saati çizelgesi.
    cfg = (
        await db.execute(select(SchoolTimeConfig).where(SchoolTimeConfig.tenant_id == ist.id))
    ).scalars().first()
    if not cfg:
        cfg = SchoolTimeConfig(
            tenant_id=ist.id, name="12. Sınıf YKS Çalışma Çizelgesi",
            start_hour="09:00", end_hour="18:00", lesson_duration_min=45,
            break_duration_min=15, lunch_break_duration_min=45, daily_lesson_count=9,
        )
        db.add(cfg)
        await db.flush()

    have_slots = await db.scalar(
        select(func.count(LessonTimeSlot.id)).where(LessonTimeSlot.config_id == cfg.id)
    )
    if not have_slots:
        for num, start, end in LESSON_SLOTS:
            db.add(LessonTimeSlot(
                tenant_id=ist.id, config_id=cfg.id, slot_number=num,
                start_time=_time(start), end_time=_time(end), label=f"{num}. Ders",
            ))
    log("  [5/6] Ders saatleri hazır.")

    # 6. Haftalık ders programı.
    teacher = created_users.get("burak.aksoy")
    added = 0
    for day, slots in WEEKLY_SCHEDULE.items():
        for slot_no, subject in slots.items():
            exists = (
                await db.execute(select(BranchSchedule).where(
                    BranchSchedule.tenant_id == ist.id,
                    BranchSchedule.branch_id == branch.id,
                    BranchSchedule.day_of_week == day,
                    BranchSchedule.slot_number == slot_no,
                ))
            ).scalars().first()
            if exists:
                continue
            db.add(BranchSchedule(
                tenant_id=ist.id, branch_id=branch.id, day_of_week=day, slot_number=slot_no,
                custom_subject_name=subject,
                teacher_user_id=teacher.id if (teacher and "Matemat" in subject) else None,
            ))
            added += 1
    log(f"  [6/6] Ders programı hazır ({added} yeni satır).")

    if teacher:
        await seed_risk_students(db, ist.id, teacher.id)
        await seed_demo_tasks(db, ist.id)

    if account_changes:
        print("[OLTVIA] Demo hesapları bu depodaki ortak değerlere sabitlendi:")
        for c in account_changes:
            print(f"         - {c}")

    return {
        "tenant_id": ist.id,
        "branch_id": branch.id,
        "student_user_id": child.id if child else None,
        "account_changes": account_changes,
    }


async def ensure_demo_accounts(db: AsyncSession, *, verbose: bool = True) -> list[str]:
    """
    Demo hesaplarının VAR ve parolalarının KANONİK olduğunu garanti eder.

    `seed_demo_data` yalnızca veritabanı boşken çalışır. Veritabanında başka
    kayıtlar varsa (ör. arayüzden elle açılmış kullanıcılar, yarım kalmış bir
    kurulum) demo hesapları hiç oluşmuyor ve her geliştiricinin makinesinde
    farklı giriş bilgileri oluşuyordu. Bu fonksiyon her açılışta çalışır,
    yalnızca aşağıdaki listede tanımlı hesaplara dokunur ve onları bu dosyadaki
    değerlere sabitler. Başka hiçbir kullanıcıya, veriye veya okula dokunmaz.

    Döndürdüğü liste, oluşturulan veya parolası düzeltilen hesapları içerir.
    """
    if settings.is_production:
        return []

    changed: list[str] = []

    # Süperadmin (tenant'sız)
    before = (await db.execute(select(User).where(User.username == SUPERADMIN["username"], User.tenant_id.is_(None)))).scalars().first()
    await _get_or_create_user(db, None, {**SUPERADMIN, "role": "superadmin"})
    if before is None:
        changed.append(f"superadmin/{SUPERADMIN['username']} (oluşturuldu)")
    elif not verify_password(SUPERADMIN["password"], before.hashed_password):
        changed.append(f"superadmin/{SUPERADMIN['username']} (parola sıfırlandı)")

    # Okullar ve okul kullanıcıları
    for spec, users in ((TENANTS[0], IST_USERS), (TENANTS[1], ANK_USERS)):
        tenant = (await db.execute(select(Tenant).where(Tenant.code == spec["code"]))).scalars().first()
        if tenant is None:
            # Okul yoksa tam kurulum gerekir; burada sessizce atlanır.
            continue
        for u in users:
            before = (
                await db.execute(select(User).where(User.username == u["username"], User.tenant_id == tenant.id))
            ).scalars().first()
            await _get_or_create_user(db, tenant.id, u)
            if before is None:
                changed.append(f"{spec['code']}/{u['username']} (oluşturuldu)")
            elif not verify_password(u["password"], before.hashed_password):
                changed.append(f"{spec['code']}/{u['username']} (parola sıfırlandı)")

    if changed and verbose:
        print("[OLTVIA] Demo hesapları ortak değerlere sabitlendi:")
        for c in changed:
            print(f"         - {c}")

    return changed


async def reset_demo_data(db: AsyncSession) -> None:
    """Demo tenant'larını siler. CASCADE ile bağlı tüm veri de gider."""
    if settings.is_production:
        raise RuntimeError("Üretim ortamında sıfırlama yapılamaz.")
    codes = [t["code"] for t in TENANTS]
    await db.execute(delete(Tenant).where(Tenant.code.in_(codes)))
    await db.execute(delete(User).where(User.tenant_id.is_(None), User.role == "superadmin"))
    await db.flush()


def print_credentials() -> None:
    """Giriş bilgilerini tek yerden, okunur biçimde yazdırır."""
    print("\n  OLTVIA — Demo Giriş Bilgileri")
    print("  " + "─" * 62)
    print(f"  {'Rol':<14} {'Okul Kodu':<11} {'Kullanıcı':<15} Parola")
    print("  " + "─" * 62)
    print(f"  {'superadmin':<14} {'—':<11} {SUPERADMIN['username']:<15} {SUPERADMIN['password']}")
    for u in IST_USERS:
        print(f"  {u['role']:<14} {'IST-101':<11} {u['username']:<15} {u['password']}")
    for u in ANK_USERS:
        print(f"  {u['role']:<14} {'ANK-102':<11} {u['username']:<15} {u['password']}")
    print("  " + "─" * 62)
    print("  Öğrenci girişi: Okul Kodu IST-101 · Kullanıcı 'arda' (ya da 1094) · oltvia2026\n")


async def _run(reset: bool, with_exams: bool) -> None:
    async with tenant_session(tenant_id=None) as db:
        if reset:
            print("  Mevcut demo veri siliniyor…")
            await reset_demo_data(db)
        print("  Demo verisi kuruluyor…")
        await seed_demo_data(db)

    if with_exams:
        # Sınav verisi kendi oturumunu açar; demo kayıtları yazıldıktan sonra çalışmalı.
        from app.seeds.exam_seed import seed_exam_data
        await seed_exam_data()

    print_credentials()


def main() -> None:
    p = argparse.ArgumentParser(description="OLTVIA demo ortamını kurar.")
    p.add_argument("--reset", action="store_true", help="Mevcut demo veriyi silip yeniden kurar.")
    p.add_argument("--no-exams", action="store_true", help="Sınav/deneme verisini kurma.")
    p.add_argument("--print", dest="only_print", action="store_true",
                   help="Hiçbir şey kurmadan yalnızca giriş bilgilerini yazdırır.")
    args = p.parse_args()

    if args.only_print:
        print_credentials()
        return

    asyncio.run(_run(reset=args.reset, with_exams=not args.no_exams))


if __name__ == "__main__":
    main()
