import uuid
from datetime import datetime, timezone
from sqlalchemy import text
from sqlalchemy.future import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.base import Base
from app.db.session import engine, AsyncSessionLocal
from app.models.tenant import Tenant
from app.models.user import User
from app.legacy.security import get_password_hash
from app.legacy.config import settings

is_sqlite = bool(settings.DATABASE_URL and "sqlite" in settings.DATABASE_URL)

async def ensure_schema_tables(db: AsyncSession, schema_name: str):
    """
    Şema veya SQLite izole tablolarını oluşturur.
    """
    if is_sqlite:
        users_tbl = f'"{schema_name}__users"'
        students_tbl = f'"{schema_name}__students"'
        teachers_tbl = f'"{schema_name}__teachers"'
        parents_tbl = f'"{schema_name}__parents"'

        create_tables_sql = f"""
        CREATE TABLE IF NOT EXISTS {users_tbl} (
            id TEXT PRIMARY KEY,
            email VARCHAR(255) NOT NULL UNIQUE,
            full_name VARCHAR(255) NOT NULL,
            role VARCHAR(50) NOT NULL,
            hashed_password VARCHAR(255) NOT NULL,
            is_active BOOLEAN NOT NULL DEFAULT 1,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS {students_tbl} (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL REFERENCES {users_tbl}(id) ON DELETE CASCADE,
            student_number VARCHAR(50) NOT NULL UNIQUE,
            grade VARCHAR(20) NOT NULL DEFAULT '12',
            class_name VARCHAR(50) NOT NULL DEFAULT '12-A',
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS {teachers_tbl} (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL REFERENCES {users_tbl}(id) ON DELETE CASCADE,
            branch VARCHAR(100) NOT NULL,
            title VARCHAR(100) DEFAULT 'Öğretmen',
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS {parents_tbl} (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL REFERENCES {users_tbl}(id) ON DELETE CASCADE,
            phone VARCHAR(50) NULL,
            student_id TEXT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        """
        for stmt in create_tables_sql.strip().split(";"):
            if stmt.strip():
                await db.execute(text(stmt))
    else:
        await db.execute(text(f'CREATE SCHEMA IF NOT EXISTS "{schema_name}"'))
        create_tables_sql = f"""
        CREATE TABLE IF NOT EXISTS "{schema_name}".users (
            id UUID PRIMARY KEY,
            email VARCHAR(255) NOT NULL UNIQUE,
            full_name VARCHAR(255) NOT NULL,
            role VARCHAR(50) NOT NULL,
            hashed_password VARCHAR(255) NOT NULL,
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS "{schema_name}".students (
            id UUID PRIMARY KEY,
            user_id UUID NOT NULL REFERENCES "{schema_name}".users(id) ON DELETE CASCADE,
            student_number VARCHAR(50) NOT NULL UNIQUE,
            grade VARCHAR(20) NOT NULL DEFAULT '12',
            class_name VARCHAR(50) NOT NULL DEFAULT '12-A',
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS "{schema_name}".teachers (
            id UUID PRIMARY KEY,
            user_id UUID NOT NULL REFERENCES "{schema_name}".users(id) ON DELETE CASCADE,
            branch VARCHAR(100) NOT NULL,
            title VARCHAR(100) DEFAULT 'Öğretmen',
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS "{schema_name}".parents (
            id UUID PRIMARY KEY,
            user_id UUID NOT NULL REFERENCES "{schema_name}".users(id) ON DELETE CASCADE,
            phone VARCHAR(50) NULL,
            student_id UUID NULL,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );
        """
        await db.execute(text(create_tables_sql))

async def init_db():
    # 1. Base metadata tablolarını oluştur
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    hashed_pwd = get_password_hash("oltvia2026")
    now = datetime.now(timezone.utc)

    async with AsyncSessionLocal() as session:
        # -------------------------------------------------------------
        # 1. OKUL: İstanbul Oltvia Lisesi (ist_oltvia)
        # -------------------------------------------------------------
        res_oltvia = await session.execute(
            select(Tenant).where(Tenant.school_code.in_(["ist_oltvia", "ist-oltvia"]))
        )
        tenant_oltvia = res_oltvia.scalars().first()
        if not tenant_oltvia:
            tenant_oltvia = Tenant(
                id=uuid.UUID("bb6ae3a0f7cf4975a88aa9aad08250e9"),
                school_code="ist_oltvia",
                school_name="İstanbul Oltvia Lisesi",
                name="İstanbul Oltvia Lisesi",
                code="ist_oltvia",
                schema_name="schema_ist_oltvia",
                domain="oltvia.k12.tr",
                is_active=True
            )
            session.add(tenant_oltvia)
            await session.commit()
            await session.refresh(tenant_oltvia)
            print(f"✅ Demo Kurum Oluşturuldu: {tenant_oltvia.school_name} ({tenant_oltvia.school_code})")

        # İzole şema tablolarını kur
        await ensure_schema_tables(session, "schema_ist_oltvia")

        # İzole şema tablo isimleri
        schema_name = "schema_ist_oltvia"
        u_tbl = f'"{schema_name}__users"' if is_sqlite else f'"{schema_name}".users'
        s_tbl = f'"{schema_name}__students"' if is_sqlite else f'"{schema_name}".students'
        t_tbl = f'"{schema_name}__teachers"' if is_sqlite else f'"{schema_name}".teachers'
        p_tbl = f'"{schema_name}__parents"' if is_sqlite else f'"{schema_name}".parents'

        # A) Okul Yöneticisi Seed Et
        chk_adm = await session.execute(text(f"SELECT id FROM {u_tbl} WHERE LOWER(email) = 'admin@ist_oltvia.olvia.internal'"))
        if not chk_adm.first():
            adm_id = str(uuid.uuid4()) if is_sqlite else uuid.uuid4()
            await session.execute(
                text(f"""
                    INSERT INTO {u_tbl} (id, email, full_name, role, hashed_password, is_active, created_at)
                    VALUES (:id, 'admin@ist_oltvia.olvia.internal', 'İstanbul Oltvia Lisesi Yöneticisi', 'SCHOOL_ADMIN', :pwd, 1, :now)
                """),
                {"id": adm_id, "pwd": hashed_pwd, "now": now}
            )
            print("✅ Okul Yöneticisi Eklendi: admin@ist_oltvia.olvia.internal (ist_oltvia)")

        # B) Öğrenci 1: Mustafa Onur Çakal Seed Et
        chk_onur = await session.execute(text(f"SELECT id FROM {u_tbl} WHERE LOWER(email) = 'onur.cakal@ogrenci.oltvia.k12.tr'"))
        onur_user_id = None
        onur_student_id = None
        onur_row = chk_onur.first()
        if not onur_row:
            onur_user_id = str(uuid.uuid4()) if is_sqlite else uuid.uuid4()
            onur_student_id = str(uuid.uuid4()) if is_sqlite else uuid.uuid4()
            await session.execute(
                text(f"""
                    INSERT INTO {u_tbl} (id, email, full_name, role, hashed_password, is_active, created_at)
                    VALUES (:id, 'onur.cakal@ogrenci.oltvia.k12.tr', 'Mustafa Onur Çakal', 'ogrenci', :pwd, 1, :now)
                """),
                {"id": onur_user_id, "pwd": hashed_pwd, "now": now}
            )
            await session.execute(
                text(f"""
                    INSERT INTO {s_tbl} (id, user_id, student_number, grade, class_name, created_at)
                    VALUES (:id, :uid, '20261001', '12', '12-A', :now)
                """),
                {"id": onur_student_id, "uid": onur_user_id, "now": now}
            )
            print("✅ Öğrenci Eklendi: Mustafa Onur Çakal (No: 20261001 - 12-A)")
        else:
            onur_user_id = onur_row[0]

        # C) Öğrenci 2: Deniz Kaya Seed Et
        chk_deniz = await session.execute(text(f"SELECT id FROM {u_tbl} WHERE LOWER(email) = 'deniz.kaya@ogrenci.oltvia.k12.tr'"))
        if not chk_deniz.first():
            deniz_uid = str(uuid.uuid4()) if is_sqlite else uuid.uuid4()
            deniz_sid = str(uuid.uuid4()) if is_sqlite else uuid.uuid4()
            await session.execute(
                text(f"""
                    INSERT INTO {u_tbl} (id, email, full_name, role, hashed_password, is_active, created_at)
                    VALUES (:id, 'deniz.kaya@ogrenci.oltvia.k12.tr', 'Deniz Kaya', 'ogrenci', :pwd, 1, :now)
                """),
                {"id": deniz_uid, "pwd": hashed_pwd, "now": now}
            )
            await session.execute(
                text(f"""
                    INSERT INTO {s_tbl} (id, user_id, student_number, grade, class_name, created_at)
                    VALUES (:id, :uid, '20261002', '12', '12-B', :now)
                """),
                {"id": deniz_sid, "uid": deniz_uid, "now": now}
            )
            print("✅ Öğrenci Eklendi: Deniz Kaya (No: 20261002 - 12-B)")

        # D) Öğretmen: Zeynep Kaya Seed Et
        chk_tea = await session.execute(text(f"SELECT id FROM {u_tbl} WHERE LOWER(email) = 'ogretmen@oltvia.k12.tr'"))
        if not chk_tea.first():
            tea_uid = str(uuid.uuid4()) if is_sqlite else uuid.uuid4()
            tea_tid = str(uuid.uuid4()) if is_sqlite else uuid.uuid4()
            await session.execute(
                text(f"""
                    INSERT INTO {u_tbl} (id, email, full_name, role, hashed_password, is_active, created_at)
                    VALUES (:id, 'ogretmen@oltvia.k12.tr', 'Zeynep Kaya', 'ogretmen', :pwd, 1, :now)
                """),
                {"id": tea_uid, "pwd": hashed_pwd, "now": now}
            )
            await session.execute(
                text(f"""
                    INSERT INTO {t_tbl} (id, user_id, branch, title, created_at)
                    VALUES (:id, :uid, 'Matematik', 'Başöğretmen', :now)
                """),
                {"id": tea_tid, "uid": tea_uid, "now": now}
            )
            print("✅ Öğretmen Eklendi: Zeynep Kaya (ogretmen@oltvia.k12.tr - Matematik)")

        # E) Veli: Mustafa Çakal Seed Et
        chk_par = await session.execute(text(f"SELECT id FROM {u_tbl} WHERE LOWER(email) = 'veli@oltvia.com'"))
        if not chk_par.first():
            par_uid = str(uuid.uuid4()) if is_sqlite else uuid.uuid4()
            par_pid = str(uuid.uuid4()) if is_sqlite else uuid.uuid4()
            await session.execute(
                text(f"""
                    INSERT INTO {u_tbl} (id, email, full_name, role, hashed_password, is_active, created_at)
                    VALUES (:id, 'veli@oltvia.com', 'Mustafa Çakal (Onur''un Velisi)', 'veli', :pwd, 1, :now)
                """),
                {"id": par_uid, "pwd": hashed_pwd, "now": now}
            )
            await session.execute(
                text(f"""
                    INSERT INTO {p_tbl} (id, user_id, phone, student_id, created_at)
                    VALUES (:id, :uid, '05321234567', :sid, :now)
                """),
                {"id": par_pid, "uid": par_uid, "sid": onur_student_id, "now": now}
            )
            print("✅ Veli Eklendi: Mustafa Çakal (05321234567 - Onur'un Velisi)")

        # -------------------------------------------------------------
        # 2. OKUL: İstanbul Atatürk Fen Lisesi (ist-1094) (Geriye Dönük Uyumluluk)
        # -------------------------------------------------------------
        res_fen = await session.execute(
            select(Tenant).where(Tenant.school_code.in_(["ist-1094", "ist_1094"]))
        )
        tenant_fen = res_fen.scalars().first()
        if not tenant_fen:
            tenant_fen = Tenant(
                id=uuid.UUID("3206754bbcf94d17be91ef46664a660e"),
                school_code="ist-1094",
                school_name="İstanbul Atatürk Fen Lisesi",
                name="İstanbul Atatürk Fen Lisesi",
                code="ist-1094",
                schema_name="schema_ist_1094",
                domain="ataturkfen.oltvia.com",
                is_active=True
            )
            session.add(tenant_fen)
            await session.commit()
            await session.refresh(tenant_fen)
            print(f"✅ Demo Kurum Oluşturuldu: {tenant_fen.school_name} ({tenant_fen.school_code})")

        await ensure_schema_tables(session, "schema_ist_1094")

        # 3. Public User Tablosu Seed (Eski bileşenler için geriye dönük uyumluluk)
        res_student = await session.execute(
            select(User).where(User.student_number == "20261001")
        )
        if not res_student.scalars().first():
            student = User(
                tenant_id=tenant_oltvia.id,
                role="ogrenci",
                full_name="Mustafa Onur Çakal",
                student_number="20261001",
                identity_number="10000000001",
                email="onur.cakal@ogrenci.oltvia.k12.tr",
                phone_number="05300000001",
                hashed_password=hashed_pwd,
                is_active=True
            )
            session.add(student)

        res_student_fen = await session.execute(
            select(User).where(User.student_number == "20261048")
        )
        if not res_student_fen.scalars().first():
            student_fen = User(
                tenant_id=tenant_fen.id,
                role="ogrenci",
                full_name="Arda Yılmaz",
                student_number="20261048",
                identity_number="10000000002",
                email="arda.yilmaz@ogrenci.fenlisesi.k12.tr",
                phone_number="05300000002",
                hashed_password=hashed_pwd,
                is_active=True
            )
            session.add(student_fen)

        res_teacher = await session.execute(
            select(User).where(User.email == "ogretmen@oltvia.k12.tr")
        )
        if not res_teacher.scalars().first():
            teacher = User(
                tenant_id=tenant_oltvia.id,
                role="ogretmen",
                full_name="Zeynep Kaya",
                email="ogretmen@oltvia.k12.tr",
                phone_number="05321112233",
                identity_number="10000000003",
                hashed_password=hashed_pwd,
                is_active=True
            )
            session.add(teacher)

        res_admin = await session.execute(
            select(User).where(User.email == "idare@oltvia.com")
        )
        if not res_admin.scalars().first():
            admin_user = User(
                tenant_id=tenant_oltvia.id,
                role="idare",
                full_name="İstanbul Oltvia İdaresi",
                email="idare@oltvia.com",
                phone_number="05329998877",
                identity_number="10000000004",
                hashed_password=hashed_pwd,
                is_active=True
            )
            session.add(admin_user)

        res_parent = await session.execute(
            select(User).where(User.phone_number == "05321234567")
        )
        if not res_parent.scalars().first():
            parent = User(
                tenant_id=tenant_oltvia.id,
                role="veli",
                full_name="Mustafa Çakal (Onur'un Velisi)",
                email="veli@oltvia.com",
                phone_number="05321234567",
                identity_number="10000000005",
                hashed_password=hashed_pwd,
                is_active=True
            )
            session.add(parent)

        await session.commit()
        print("🚀 Senkronize Veritabanı, Kurumlar ve Roller Başarıyla Hazırlandı!")

if __name__ == "__main__":
    import asyncio
    asyncio.run(init_db())

if __name__ == "__main__":
    import asyncio
    asyncio.run(init_db())
