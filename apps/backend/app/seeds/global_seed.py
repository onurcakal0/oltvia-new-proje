"""
OLTVIA — Global Veri Tohumlama Motoru (Global Seed Script).

Sistemin kurulumunda çalışan ve tüm okullar (tenant'lar) tarafından miras alınan:
1. MEB Müfredatı (9-12. Sınıf, Dersler, Üniteler, Konular, Bloom Taksonomili Kazanımlar).
2. Global Zaman Şablonu (8 Ders, 40 dk ders, 10 dk teneffüs, 45 dk öğle arası ve saat slotları).
3. Global Arayüz / Tema Ayarları (OLTVIA Liquid Glass Dark, #6366f1, #a855f7).
4. Global Stream / Gamification Kuralları (XP, Streak çarpanı, Zorluk ağırlıkları).
5. Global Yetki / Rol Matrisi (RBAC Permissions).
"""

from __future__ import annotations

import asyncio
from datetime import time
from typing import Any
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.models.curriculum import CurriculumTopic, CurriculumUnit, LearningOutcome, Subject
from app.models.settings_permissions import Permission, RolePermission, SystemSetting
from app.models.time import LessonTimeSlot, SchoolTimeConfig
from app.models.ui_stream import StreamCalculationRule, UIThemeConfig


async def seed_global_data(session: AsyncSession) -> None:
    """Tüm global şablon verilerini idempotent (tekrar çalıştırılabilir) şekilde veritabanına ekler."""

    # -------------------------------------------------------------------------
    # 1. Global UI & Stream Kuralları
    # -------------------------------------------------------------------------
    theme_check = await session.execute(
        select(UIThemeConfig).where(UIThemeConfig.tenant_id.is_(None))
    )
    if not theme_check.scalars().first():
        global_theme = UIThemeConfig(
            tenant_id=None,
            theme_name="OLTVIA Liquid Glass Dark",
            primary_color="#6366f1",
            accent_color="#a855f7",
            glass_effect=True,
            border_radius="12px",
            custom_css=":root { --glass-bg: rgba(18, 16, 38, 0.7); --glass-blur: 16px; }",
        )
        session.add(global_theme)

    rule_check = await session.execute(
        select(StreamCalculationRule).where(StreamCalculationRule.tenant_id.is_(None))
    )
    if not rule_check.scalars().first():
        global_rule = StreamCalculationRule(
            tenant_id=None,
            rule_name="Standart Oltvia Algoritması",
            xp_per_question=10,
            streak_multiplier=1.2,
            difficulty_weights={"easy": 1.0, "medium": 1.5, "hard": 2.5},
            leaderboard_scope="branch",
        )
        session.add(global_rule)

    # -------------------------------------------------------------------------
    # 2. Global Zaman Şablonu ve Ders Saatleri
    # -------------------------------------------------------------------------
    time_config_check = await session.execute(
        select(SchoolTimeConfig).where(SchoolTimeConfig.tenant_id.is_(None))
    )
    global_time = time_config_check.scalars().first()
    if not global_time:
        global_time = SchoolTimeConfig(
            tenant_id=None,
            name="Standart MEB Çizelgesi",
            lesson_duration_min=40,
            break_duration_min=10,
            lunch_break_duration_min=45,
            daily_lesson_count=8,
        )
        session.add(global_time)
        await session.flush()

        # 8 Slot oluştur (Sabah 08:30 başlangıç)
        slots_data = [
            (1, time(8, 30), time(9, 10)),
            (2, time(9, 20), time(10, 0)),
            (3, time(10, 10), time(10, 50)),
            (4, time(11, 0), time(11, 40)),
            # 45 dk öğle arası
            (5, time(12, 25), time(13, 5)),
            (6, time(13, 15), time(13, 55)),
            (7, time(14, 5), time(14, 45)),
            (8, time(14, 55), time(15, 35)),
        ]
        for slot_num, s_time, e_time in slots_data:
            session.add(
                LessonTimeSlot(
                    tenant_id=None,
                    config_id=global_time.id,
                    slot_number=slot_num,
                    start_time=s_time,
                    end_time=e_time,
                )
            )

    # -------------------------------------------------------------------------
    # 3. Global İzinler ve Rol Matrisi (RBAC)
    # -------------------------------------------------------------------------
    permissions_data = [
        # Auth
        ("auth:login", "Sisteme Giriş Yapma", "auth"),
        ("auth:refresh", "Oturum Yenileme", "auth"),
        ("auth:logout", "Çıkış Yapma", "auth"),
        # Öğrenci
        ("student:read", "Öğrenci Profili Görüntüleme", "student"),
        ("student:update_state", "Öğrenci UI/Çalışma Durumu Kaydetme", "student"),
        ("student:solve_question", "Soru Çözme ve İlerleme", "student"),
        ("student:view_streak", "Streak ve Gamification Görüntüleme", "student"),
        ("student:chat_ai", "Sokratik AI ile Sohbet", "student"),
        # Öğretmen
        ("teacher:read", "Öğretmen Profili ve Dersleri Görüntüleme", "teacher"),
        ("teacher:update_curriculum", "Kazanım İşleme Durumu Güncelleme", "teacher"),
        ("teacher:assign_homework", "Ödev Verme ve Düzenleme", "teacher"),
        ("teacher:grade_homework", "Ödev Notlandırma ve Geri Bildirim", "teacher"),
        ("teacher:pdr_record", "PDR ve Rehberlik Notu Girme", "teacher"),
        # Veli
        ("parent:read", "Veli Portalı Görüntüleme", "parent"),
        ("parent:view_progress", "Öğrenci Gelişim Takibi", "parent"),
        ("parent:view_finances", "Taksit ve Finans Bilgisi", "parent"),
        # Okul İdare
        ("school_admin:manage_users", "Okul Kullanıcılarını Yönetme", "school_admin"),
        ("school_admin:manage_branches", "Sınıf ve Şubeleri Yönetme", "school_admin"),
        ("school_admin:view_reports", "Okul Analiz ve Raporları", "school_admin"),
        ("school_admin:manage_schedule", "Zil ve Ders Programını Yönetme", "school_admin"),
        # Superadmin
        ("superadmin:manage_tenants", "Tüm Okulları ve Lisansları Yönetme", "superadmin"),
        ("superadmin:all", "Sistem Geneli Tam Yetki", "superadmin"),
    ]

    for code, name, module in permissions_data:
        p_check = await session.execute(select(Permission).where(Permission.code == code))
        if not p_check.scalars().first():
            session.add(Permission(code=code, name=name, module=module))

    await session.flush()

    # Varsayılan Rol İzin Eşleştirmeleri
    role_defaults: dict[str, list[str]] = {
        "student": [
            "auth:login", "auth:refresh", "auth:logout",
            "student:read", "student:update_state", "student:solve_question",
            "student:view_streak", "student:chat_ai",
        ],
        "teacher": [
            "auth:login", "auth:refresh", "auth:logout",
            "teacher:read", "teacher:update_curriculum", "teacher:assign_homework",
            "teacher:grade_homework", "teacher:pdr_record",
        ],
        "parent": [
            "auth:login", "auth:refresh", "auth:logout",
            "parent:read", "parent:view_progress", "parent:view_finances",
        ],
        "school_admin": [
            "auth:login", "auth:refresh", "auth:logout",
            "school_admin:manage_users", "school_admin:manage_branches",
            "school_admin:view_reports", "school_admin:manage_schedule",
            "teacher:read", "student:read", "parent:read",
        ],
        "superadmin": [
            "auth:login", "auth:refresh", "auth:logout",
            "superadmin:manage_tenants", "superadmin:all",
        ],
    }

    for role_name, perms in role_defaults.items():
        for perm_code in perms:
            rp_check = await session.execute(
                select(RolePermission).where(
                    RolePermission.tenant_id.is_(None),
                    RolePermission.role == role_name,
                    RolePermission.permission_code == perm_code,
                )
            )
            if not rp_check.scalars().first():
                session.add(
                    RolePermission(
                        tenant_id=None,
                        role=role_name,
                        permission_code=perm_code,
                        is_granted=True,
                    )
                )

    # -------------------------------------------------------------------------
    # 4. Global MEB Müfredatı (Kazanımlar ve Taksonomi)
    # -------------------------------------------------------------------------
    curriculum_dataset = [
        {
            "code": "MAT",
            "name": "Matematik",
            "grade_level": 10,
            "field_type": "Ortak",
            "units": [
                {
                    "number": 1,
                    "name": "Sayma ve Olasılık",
                    "topics": [
                        {
                            "name": "Sıralama ve Seçme (Permütasyon & Kombinasyon)",
                            "order": 1,
                            "outcomes": [
                                ("MAT.10.1.1", "Olayların gerçekleşme sayısını toplama ve çarpma yöntemlerini kullanarak hesaplar.", "Uygulama"),
                                ("MAT.10.1.2", "Sınırlı sayıda elemanın n'li permütasyonlarını hesaplar.", "Uygulama"),
                            ],
                        },
                    ],
                },
                {
                    "number": 2,
                    "name": "Fonksiyonlar",
                    "topics": [
                        {
                            "name": "Fonksiyon Kavramı ve Gösterimi",
                            "order": 1,
                            "outcomes": [
                                ("MAT.10.2.1", "Fonksiyonlarla ilgili problem durumlarını modelleyerek açıklar.", "Anlama"),
                                ("MAT.10.2.2", "Fonksiyonların grafiklerini çizer ve yorumlar.", "Analiz"),
                            ],
                        },
                    ],
                },
            ],
        },
        {
            "code": "FIZ",
            "name": "Fizik",
            "grade_level": 10,
            "field_type": "Sayısal",
            "units": [
                {
                    "number": 1,
                    "name": "Elektrik ve Manyetizma",
                    "topics": [
                        {
                            "name": "Elektrik Akımı, Direnç ve Potansiyel Farkı",
                            "order": 1,
                            "outcomes": [
                                ("FIZ.10.1.1", "Elektrik akımı, potansiyel farkı ve direnç arasındaki ilişkiyi Ohm Yasası ile açıklar.", "Anlama"),
                                ("FIZ.10.1.2", "Dirençlerin bağlanması ile ilgili devre hesaplamalarını yapar.", "Uygulama"),
                            ],
                        },
                    ],
                },
            ],
        },
        {
            "code": "KIM",
            "name": "Kimya",
            "grade_level": 10,
            "field_type": "Sayısal",
            "units": [
                {
                    "number": 1,
                    "name": "Kimyanın Temel Kanunları ve Kimyasal Hesaplamalar",
                    "topics": [
                        {
                            "name": "Mol Kavramı",
                            "order": 1,
                            "outcomes": [
                                ("KIM.10.1.1", "Mol kavramını tarihsel süreç ve Avogadro sayısı ile açıklar.", "Anlama"),
                            ],
                        },
                    ],
                },
            ],
        },
        {
            "code": "EDE",
            "name": "Türk Dili ve Edebiyatı",
            "grade_level": 10,
            "field_type": "Ortak",
            "units": [
                {
                    "number": 1,
                    "name": "Giriş ve Edebiyatın Tarih ve Dinle İlişkisi",
                    "topics": [
                        {
                            "name": "Türk Edebiyatının Dönemleri",
                            "order": 1,
                            "outcomes": [
                                ("EDE.10.1.1", "Edebiyat ile tarih ve din arasındaki ilişkiyi metinler üzerinden inceler.", "Analiz"),
                            ],
                        },
                    ],
                },
            ],
        },
    ]

    for sub_data in curriculum_dataset:
        s_check = await session.execute(
            select(Subject).where(
                Subject.tenant_id.is_(None),
                Subject.grade_level == sub_data["grade_level"],
                Subject.code == sub_data["code"],
            )
        )
        subject = s_check.scalars().first()
        if not subject:
            subject = Subject(
                tenant_id=None,
                code=sub_data["code"],
                name=sub_data["name"],
                grade_level=sub_data["grade_level"],
                field_type=sub_data["field_type"],
                is_global=True,
            )
            session.add(subject)
            await session.flush()

        for unit_data in sub_data.get("units", []):
            u_check = await session.execute(
                select(CurriculumUnit).where(
                    CurriculumUnit.tenant_id.is_(None),
                    CurriculumUnit.subject_id == subject.id,
                    CurriculumUnit.unit_number == unit_data["number"],
                )
            )
            unit = u_check.scalars().first()
            if not unit:
                unit = CurriculumUnit(
                    tenant_id=None,
                    subject_id=subject.id,
                    unit_number=unit_data["number"],
                    name=unit_data["name"],
                    is_global=True,
                )
                session.add(unit)
                await session.flush()

            for top_data in unit_data.get("topics", []):
                t_check = await session.execute(
                    select(CurriculumTopic).where(
                        CurriculumTopic.tenant_id.is_(None),
                        CurriculumTopic.unit_id == unit.id,
                        CurriculumTopic.order_num == top_data["order"],
                    )
                )
                topic = t_check.scalars().first()
                if not topic:
                    topic = CurriculumTopic(
                        tenant_id=None,
                        unit_id=unit.id,
                        name=top_data["name"],
                        order_num=top_data["order"],
                        is_global=True,
                    )
                    session.add(topic)
                    await session.flush()

                for o_code, o_desc, o_bloom in top_data.get("outcomes", []):
                    o_check = await session.execute(
                        select(LearningOutcome).where(
                            LearningOutcome.tenant_id.is_(None),
                            LearningOutcome.topic_id == topic.id,
                            LearningOutcome.code == o_code,
                        )
                    )
                    if not o_check.scalars().first():
                        session.add(
                            LearningOutcome(
                                tenant_id=None,
                                topic_id=topic.id,
                                code=o_code,
                                description=o_desc,
                                bloom_taxonomy_level=o_bloom,
                                is_global=True,
                            )
                        )

    await session.commit()
    print(">>> GLOBAL SEED BAŞARIYLA TAMAMLANDI <<<")


if __name__ == "__main__":
    async def main() -> None:
        async with AsyncSessionLocal() as session:
            await seed_global_data(session)

    asyncio.run(main())
