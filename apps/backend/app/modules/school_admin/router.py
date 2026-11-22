"""
OLTVIA — Okul Yöneticisi Modülü Router'ı (School Admin Router).

Kurum içi şube, öğrenci, öğretmen, veli ve zaman çizelgesi yönetimi.
Yalnızca 'school_admin' ve 'superadmin' rolleri tarafından erişilebilir.
"""

from __future__ import annotations

import uuid
from typing import Any
from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import get_current_tenant_id, require_tenant_id
from app.core.database import get_db
from app.core.exceptions import AppError, NotFoundError
from app.core.permissions import require_roles
from app.core.security import hash_password
from app.models.branch import Branch, BranchTeacherAssignment
from app.models.time import LessonTimeSlot, SchoolTimeConfig
from app.models.user import ParentProfile, StudentProfile, TeacherProfile, User

router = APIRouter(
    prefix="/school-admin",
    tags=["School Admin"],
    dependencies=[Depends(require_roles("school_admin", "superadmin"))],
)


# ---------------------------------------------------------------------- Schemas
class BranchCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=50, description="Örn: 10-A")
    grade_level: int = Field(ge=1, le=12)
    academic_year: str = Field(default="2024-2025")
    classroom_capacity: int = Field(default=30)


class AssignTeacherRequest(BaseModel):
    teacher_user_id: uuid.UUID
    subject_id: uuid.UUID | None = None
    is_class_advisor: bool = False


class UserCreateRequest(BaseModel):
    role: str = Field(pattern="^(teacher|student|parent)$")
    full_name: str
    email: str | None = None
    username: str | None = None
    password: str = Field(min_length=6)
    phone_number: str | None = None
    # Öğrenciye özel
    student_number: str | None = None
    grade_level: int | None = None
    branch_id: uuid.UUID | None = None
    # Öğretmene özel
    branch_name: str | None = None
    # Veliye özel
    occupation: str | None = None


# ---------------------------------------------------------------------- Şubeler
@router.get("/branches", summary="Okulun Şubelerini Listele")
async def list_branches(
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    tenant_id = require_tenant_id()
    stmt = (
        select(Branch)
        .where(Branch.tenant_id == tenant_id, Branch.is_deleted.is_(False))
        .order_by(Branch.grade_level, Branch.name)
    )
    res = await db.execute(stmt)
    branches = res.scalars().all()
    return [
        {
            "id": str(b.id),
            "name": b.name,
            "grade_level": b.grade_level,
            "academic_year": b.academic_year,
            "capacity": b.classroom_capacity,
        }
        for b in branches
    ]


@router.post("/branches", summary="Yeni Şube Oluştur", status_code=status.HTTP_201_CREATED)
async def create_branch(
    req: BranchCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()
    branch = Branch(
        tenant_id=tenant_id,
        name=req.name,
        grade_level=req.grade_level,
        academic_year=req.academic_year,
        classroom_capacity=req.classroom_capacity,
    )
    db.add(branch)
    await db.commit()
    return {"id": str(branch.id), "name": branch.name, "grade_level": branch.grade_level}


@router.post("/branches/{branch_id}/assign-teacher", summary="Şubeye Öğretmen Ata")
async def assign_teacher_to_branch(
    branch_id: uuid.UUID,
    req: AssignTeacherRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    tenant_id = require_tenant_id()
    assignment = BranchTeacherAssignment(
        tenant_id=tenant_id,
        branch_id=branch_id,
        teacher_user_id=req.teacher_user_id,
        subject_id=req.subject_id,
        is_class_advisor=req.is_class_advisor,
    )
    db.add(assignment)
    await db.commit()
    return {"status": "success", "message": "Öğretmen şubeye atandı."}


# ---------------------------------------------------------------------- Kullanıcılar
@router.get("/users", summary="Okul Kullanıcılarını Listele")
async def list_users(
    role: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    tenant_id = require_tenant_id()
    stmt = select(User).where(User.tenant_id == tenant_id, User.is_deleted.is_(False))
    if role:
        stmt = stmt.where(User.role == role)
    res = await db.execute(stmt.order_by(User.full_name))
    users = res.scalars().all()
    return [
        {
            "id": str(u.id),
            "full_name": u.full_name,
            "email": u.email,
            "username": u.username,
            "role": u.role,
            "is_active": u.is_active,
        }
        for u in users
    ]


@router.post("/users", summary="Okula Kullanıcı Ekle", status_code=status.HTTP_201_CREATED)
async def create_user(
    req: UserCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()

    user = User(
        tenant_id=tenant_id,
        role=req.role,
        full_name=req.full_name,
        email=req.email,
        username=req.username or (req.email.split("@")[0] if req.email else None),
        hashed_password=hash_password(req.password),
        phone_number=req.phone_number,
        is_active=True,
        is_verified=True,
    )
    db.add(user)
    await db.flush()

    if req.role == "student":
        if not req.student_number:
            raise AppError(status_code=400, detail="Öğrenci numarası zorunludur.", error_code="STUDENT_NUMBER_REQUIRED")
        sp = StudentProfile(
            tenant_id=tenant_id,
            user_id=user.id,
            student_number=req.student_number,
            grade_level=req.grade_level or 10,
            branch_id=req.branch_id,
        )
        db.add(sp)
    elif req.role == "teacher":
        tp = TeacherProfile(
            tenant_id=tenant_id,
            user_id=user.id,
            branch_name=req.branch_name or "Branş Belirtilmedi",
        )
        db.add(tp)
    elif req.role == "parent":
        pp = ParentProfile(
            tenant_id=tenant_id,
            user_id=user.id,
            occupation=req.occupation,
        )
        db.add(pp)

    await db.commit()
    return {"id": str(user.id), "full_name": user.full_name, "role": user.role}


# ---------------------------------------------------------------------- İstatistikler
@router.get("/stats", summary="Okul Genel İstatistikleri")
async def get_school_stats(
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = require_tenant_id()

    s_count = await db.scalar(
        select(func.count(User.id)).where(User.tenant_id == tenant_id, User.role == "student", User.is_deleted.is_(False))
    )
    t_count = await db.scalar(
        select(func.count(User.id)).where(User.tenant_id == tenant_id, User.role == "teacher", User.is_deleted.is_(False))
    )
    b_count = await db.scalar(
        select(func.count(Branch.id)).where(Branch.tenant_id == tenant_id, Branch.is_deleted.is_(False))
    )

    return {
        "student_count": s_count or 0,
        "teacher_count": t_count or 0,
        "branch_count": b_count or 0,
    }


# ---------------------------------------------------------------------- Frontend Adaptör Uç Noktaları
class StudentDirectCreateRequest(BaseModel):
    full_name: str
    student_number: str
    grade: str | int = 10
    class_name: str | None = None
    email: str | None = None
    password: str = "oltvia2026"
    school_code: str | None = None


class TeacherDirectCreateRequest(BaseModel):
    full_name: str
    branch: str
    email: str
    phone: str | None = None
    password: str = "oltvia2026"
    school_code: str | None = None


class ParentDirectCreateRequest(BaseModel):
    full_name: str
    phone: str
    student_number: str | None = None
    email: str | None = None
    password: str = "oltvia2026"
    school_code: str | None = None


@router.get("/overview", summary="Okul İdaresi Genel Bakış & İstatistikleri")
async def get_school_overview(
    school_code: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.models.tenant import Tenant

    tenant: Tenant | None = None
    if school_code:
        t_stmt = select(Tenant).where(Tenant.code == school_code.strip().upper(), Tenant.is_deleted.is_(False))
        t_res = await db.execute(t_stmt)
        tenant = t_res.scalars().first()

    if not tenant:
        t_id = get_current_tenant_id()
        if t_id:
            t_stmt = select(Tenant).where(Tenant.id == t_id)
            t_res = await db.execute(t_stmt)
            tenant = t_res.scalars().first()

    if not tenant:
        raise NotFoundError("Okul bilgisi bulunamadı.")

    s_count = await db.scalar(
        select(func.count(User.id)).where(User.tenant_id == tenant.id, User.role == "student", User.is_deleted.is_(False))
    )
    t_count = await db.scalar(
        select(func.count(User.id)).where(User.tenant_id == tenant.id, User.role == "teacher", User.is_deleted.is_(False))
    )
    p_count = await db.scalar(
        select(func.count(User.id)).where(User.tenant_id == tenant.id, User.role == "parent", User.is_deleted.is_(False))
    )
    b_count = await db.scalar(
        select(func.count(Branch.id)).where(Branch.tenant_id == tenant.id, Branch.is_deleted.is_(False))
    )

    return {
        "school": {
            "id": str(tenant.id),
            "name": tenant.name,
            "school_name": tenant.name,
            "code": tenant.code,
            "school_code": tenant.code,
            "domain": tenant.domain,
            "subdomain": tenant.subdomain,
            "license_type": tenant.license_type,
            "max_students": tenant.max_students,
            "is_active": tenant.is_active,
        },
        "stats": {
            "total_students": s_count or 0,
            "total_teachers": t_count or 0,
            "total_parents": p_count or 0,
            "active_branches": b_count or 0,
        },
    }


@router.post("/students", summary="Frontend Doğrudan Öğrenci Ekle")
async def create_student_direct(
    req: StudentDirectCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.models.tenant import Tenant

    tenant_id = get_current_tenant_id()
    if not tenant_id and req.school_code:
        t_res = await db.execute(select(Tenant).where(Tenant.code == req.school_code.strip().upper()))
        t = t_res.scalars().first()
        if t:
            tenant_id = t.id

    if not tenant_id:
        raise AppError(status_code=400, detail="Okul kimliği tespit edilemedi.")

    user = User(
        tenant_id=tenant_id,
        role="student",
        full_name=req.full_name,
        email=req.email,
        username=req.student_number,
        hashed_password=hash_password(req.password),
        is_active=True,
        is_verified=True,
    )
    db.add(user)
    await db.flush()

    grade_int = int(str(req.grade).replace("Sınıf", "").strip() or 10)
    sp = StudentProfile(
        tenant_id=tenant_id,
        user_id=user.id,
        student_number=req.student_number,
        grade_level=grade_int,
    )
    db.add(sp)
    await db.commit()
    return {"status": "success", "id": str(user.id), "full_name": user.full_name}


@router.post("/teachers", summary="Frontend Doğrudan Öğretmen Ekle")
async def create_teacher_direct(
    req: TeacherDirectCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.models.tenant import Tenant

    tenant_id = get_current_tenant_id()
    if not tenant_id and req.school_code:
        t_res = await db.execute(select(Tenant).where(Tenant.code == req.school_code.strip().upper()))
        t = t_res.scalars().first()
        if t:
            tenant_id = t.id

    if not tenant_id:
        raise AppError(status_code=400, detail="Okul kimliği tespit edilemedi.")

    user = User(
        tenant_id=tenant_id,
        role="teacher",
        full_name=req.full_name,
        email=req.email,
        username=req.email.split("@")[0],
        hashed_password=hash_password(req.password),
        phone_number=req.phone,
        is_active=True,
        is_verified=True,
    )
    db.add(user)
    await db.flush()

    tp = TeacherProfile(
        tenant_id=tenant_id,
        user_id=user.id,
        branch_name=req.branch,
    )
    db.add(tp)
    await db.commit()
    return {"status": "success", "id": str(user.id), "full_name": user.full_name}


@router.post("/parents", summary="Frontend Doğrudan Veli Ekle")
async def create_parent_direct(
    req: ParentDirectCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.models.tenant import Tenant

    tenant_id = get_current_tenant_id()
    if not tenant_id and req.school_code:
        t_res = await db.execute(select(Tenant).where(Tenant.code == req.school_code.strip().upper()))
        t = t_res.scalars().first()
        if t:
            tenant_id = t.id

    if not tenant_id:
        raise AppError(status_code=400, detail="Okul kimliği tespit edilemedi.")

    user = User(
        tenant_id=tenant_id,
        role="parent",
        full_name=req.full_name,
        email=req.email,
        username=req.phone,
        phone_number=req.phone,
        hashed_password=hash_password(req.password),
        is_active=True,
        is_verified=True,
    )
    db.add(user)
    await db.flush()

    pp = ParentProfile(
        tenant_id=tenant_id,
        user_id=user.id,
    )
    db.add(pp)

    # Varsa öğrenci numarası ile veliyi bağla
    if req.student_number:
        sp_res = await db.execute(
            select(StudentProfile).where(
                StudentProfile.tenant_id == tenant_id,
                StudentProfile.student_number == req.student_number,
            )
        )
        st_prof = sp_res.scalars().first()
        if st_prof:
            from app.models.user import ParentStudentLink
            link = ParentStudentLink(
                tenant_id=tenant_id,
                parent_user_id=user.id,
                student_user_id=st_prof.user_id,
                relationship_type="veli",
            )
            db.add(link)

    await db.commit()
    return {"status": "success", "id": str(user.id), "full_name": user.full_name}


@router.delete("/users/{user_id}", summary="Okuldan Kullanıcı Sil")
async def delete_school_user(
    user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    stmt = select(User).where(User.id == user_id, User.is_deleted.is_(False))
    res = await db.execute(stmt)
    user = res.scalars().first()
    if not user:
        raise NotFoundError("Kullanıcı bulunamadı.")

    user.mark_deleted()
    await db.commit()
    return {"status": "success", "message": f"{user.full_name} başarıyla silindi."}
