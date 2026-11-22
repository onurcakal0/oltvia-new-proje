import uuid
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.legacy.config import settings
from app.db.session import AsyncSessionLocal
from app.models.tenant import Tenant
from app.models.user import User

router = APIRouter()
is_sqlite = bool(settings.DATABASE_URL and "sqlite" in settings.DATABASE_URL)

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session

class TaskCreate(BaseModel):
    text: str
    category: Optional[str] = "Genel"

class TaskToggle(BaseModel):
    done: Optional[bool] = None

class QuotaIncrement(BaseModel):
    solved_count: int = 10

async def resolve_student_context(db: AsyncSession, school_code: Optional[str] = None):
    clean_code = (school_code or "ist_oltvia").strip().lower()
    norm_code = clean_code.replace("-", "_")

    res = await db.execute(
        select(Tenant).where(
            (Tenant.school_code == clean_code) |
            (Tenant.schema_name == f"schema_{clean_code}") |
            (Tenant.school_code == norm_code) |
            (Tenant.schema_name == f"schema_{norm_code}")
        )
    )
    tenant = res.scalars().first()
    if not tenant:
        # Varsayılan ilk aktif kurumu getir
        res_default = await db.execute(select(Tenant).where(Tenant.is_active == True))
        tenant = res_default.scalars().first()

    if not tenant:
        raise HTTPException(status_code=404, detail="Sistemde aktif kurum bulunamadı.")

    schema = tenant.schema_name

    # Şema tabloları
    if is_sqlite:
        tbl = {
            "users": f'"{schema}__users"',
            "students": f'"{schema}__students"',
            "tasks": f'"{schema}__tasks"',
            "stats": f'"{schema}__stats"',
        }
    else:
        tbl = {
            "users": f'"{schema}".users',
            "students": f'"{schema}".students',
            "tasks": f'"{schema}".tasks',
            "stats": f'"{schema}".stats',
        }

    # Tablo varlığını garantiye al
    await ensure_student_tables(db, schema, tbl)

    return tenant, tbl

async def ensure_student_tables(db: AsyncSession, schema_name: str, tbl: dict):
    if is_sqlite:
        create_sql = f"""
        CREATE TABLE IF NOT EXISTS {tbl['tasks']} (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            text VARCHAR(255) NOT NULL,
            done BOOLEAN NOT NULL DEFAULT 0,
            category VARCHAR(50) DEFAULT 'Genel',
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        """
    else:
        create_sql = f"""
        CREATE TABLE IF NOT EXISTS {tbl['tasks']} (
            id VARCHAR(36) PRIMARY KEY,
            user_id VARCHAR(36),
            text VARCHAR(255) NOT NULL,
            done BOOLEAN NOT NULL DEFAULT FALSE,
            category VARCHAR(50) DEFAULT 'Genel',
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        """

    await db.execute(text(create_sql))
    await db.commit()

    # Eğer tasks tablosu boşsa başlangıç verilerini tohumla
    res = await db.execute(text(f"SELECT COUNT(*) FROM {tbl['tasks']}"))
    count = res.scalar() or 0
    if count == 0:
        default_tasks = [
            (str(uuid.uuid4()), "Matematik: Türev ve İntegral – 40 soru", 1, "Matematik"),
            (str(uuid.uuid4()), "Fizik: Manyetizma konu tekrarı", 0, "Fizik"),
            (str(uuid.uuid4()), "Kimya: Elektrokimya soru çözümü", 0, "Kimya"),
            (str(uuid.uuid4()), "Biyoloji: Protein sentezi özeti", 0, "Biyoloji"),
            (str(uuid.uuid4()), "Türkçe: 25 paragraf sorusu", 0, "Türkçe"),
        ]
        for tid, ttext, tdone, tcat in default_tasks:
            await db.execute(
                text(f"INSERT INTO {tbl['tasks']} (id, text, done, category) VALUES (:id, :text, :done, :cat)"),
                {"id": tid, "text": ttext, "done": tdone, "cat": tcat}
            )
        await db.commit()

@router.get("/dashboard")
async def get_student_dashboard(
    school_code: Optional[str] = Query("ist_oltvia"),
    db: AsyncSession = Depends(get_db)
):
    tenant, tbl = await resolve_student_context(db, school_code)

    # 1. Görevler (Tasks)
    task_res = await db.execute(
        text(f"SELECT id, text, done, category, created_at FROM {tbl['tasks']} ORDER BY created_at ASC")
    )
    task_rows = task_res.fetchall()
    tasks = [
        {
            "id": row[0],
            "text": row[1],
            "done": bool(row[2]),
            "category": row[3],
            "created_at": str(row[4])
        }
        for row in task_rows
    ]

    # 2. Dinamik İstatistikler ve Kartlar
    return {
        "school": {
            "school_name": tenant.school_name,
            "school_code": tenant.school_code,
            "schema_name": tenant.schema_name,
        },
        "tasks": tasks,
        "upcoming_exam": {
            "title": "Türkiye Geneli YKS Denemesi",
            "days_left": 2,
            "time": "10:15",
            "date": "15 Kasım 2026",
            "status": "Kayıt Onaylandı"
        },
        "daily_quota": {
            "solved": 165,
            "target": 200,
            "percentage": 82.5,
            "remaining": 35,
            "streak_days": 14
        },
        "weekly_stats": {
            "labels": ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"],
            "hours": [3.2, 4.5, 3.8, 6.1, 5.4, 7.2, 6.5],
            "total_hours": 36.7,
            "average_daily": 5.2
        },
        "active_courses": [
            {"name": "Matematik", "progress": 74, "color": "#8B5CF6", "topics_completed": "18/24"},
            {"name": "Fizik", "progress": 58, "color": "#3B82F6", "topics_completed": "14/24"},
            {"name": "Kimya", "progress": 50, "color": "#10B981", "topics_completed": "12/24"},
            {"name": "Biyoloji", "progress": 70, "color": "#F59E0B", "topics_completed": "17/24"},
        ],
        "next_lesson": {
            "time": "10:00",
            "subject": "İleri Matematik",
            "teacher": "Zeynep Kaya",
            "room": "Derslik 12-A",
            "minutes_left": 25,
            "status": "Canlı Hazır"
        },
        "metrics": {
            "learning_speed": "%373",
            "completion_rate": "%4,01",
            "time_spent_weekly": "10 sa",
            "time_distribution": {
                "questions": "50%",
                "concepts": "30%",
                "exams": "20%"
            }
        }
    }

@router.post("/tasks")
async def add_task(
    payload: TaskCreate,
    school_code: Optional[str] = Query("ist_oltvia"),
    db: AsyncSession = Depends(get_db)
):
    if not payload.text.strip():
        raise HTTPException(status_code=400, detail="Görev metni boş olamaz.")

    tenant, tbl = await resolve_student_context(db, school_code)
    task_id = str(uuid.uuid4())

    await db.execute(
        text(f"INSERT INTO {tbl['tasks']} (id, text, done, category) VALUES (:id, :text, :done, :cat)"),
        {"id": task_id, "text": payload.text.strip(), "done": 0, "cat": payload.category or "Genel"}
    )
    await db.commit()

    return {
        "id": task_id,
        "text": payload.text.strip(),
        "done": False,
        "category": payload.category or "Genel"
    }

@router.put("/tasks/{task_id}/toggle")
async def toggle_task(
    task_id: str,
    payload: Optional[TaskToggle] = None,
    school_code: Optional[str] = Query("ist_oltvia"),
    db: AsyncSession = Depends(get_db)
):
    tenant, tbl = await resolve_student_context(db, school_code)

    res = await db.execute(
        text(f"SELECT done FROM {tbl['tasks']} WHERE id = :id"),
        {"id": task_id}
    )
    row = res.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Görev bulunamadı.")

    current_done = bool(row[0])
    new_done = not current_done if (payload is None or payload.done is None) else payload.done

    await db.execute(
        text(f"UPDATE {tbl['tasks']} SET done = :done WHERE id = :id"),
        {"done": 1 if new_done else 0, "id": task_id}
    )
    await db.commit()

    return {"id": task_id, "done": new_done}

@router.delete("/tasks/{task_id}")
async def delete_task(
    task_id: str,
    school_code: Optional[str] = Query("ist_oltvia"),
    db: AsyncSession = Depends(get_db)
):
    tenant, tbl = await resolve_student_context(db, school_code)

    await db.execute(
        text(f"DELETE FROM {tbl['tasks']} WHERE id = :id"),
        {"id": task_id}
    )
    await db.commit()
    return {"message": "Görev başarıyla silindi.", "id": task_id}
