"""
OLTVIA — Okul Yöneticisi Modülü Router'ı (School Admin Router).

Kurum içi şube, öğrenci, öğretmen, veli ve zaman çizelgesi yönetimi.
Yalnızca 'school_admin' ve 'superadmin' rolleri tarafından erişilebilir.
"""

from __future__ import annotations

import uuid
from typing import Any
from fastapi import APIRouter, Depends, Header, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.context import get_current_tenant_id, is_superadmin, require_tenant_id
from app.core.database import get_db
from app.core.exceptions import AppError, NotFoundError
from app.core.permissions import require_roles
from app.core.security import hash_password
from app.models.branch import Branch, BranchTeacherAssignment
from app.models.tenant import Tenant
from app.models.time import LessonTimeSlot, SchoolTimeConfig
from app.models.user import ParentProfile, StudentProfile, TeacherProfile, User

router = APIRouter(
    prefix="/school-admin",
    tags=["School Admin"],
    # Tüm okul idaresi uç noktaları kimlik doğrulaması + 'school_admin' rolü gerektirir.
    # (require_roles süperadmin için koşulsuz geçiş sağlar.)
    dependencies=[Depends(require_roles("school_admin"))],
)


# ---------------------------------------------------------------------- Tenant çözümleme
async def resolve_tenant_id(
    db: AsyncSession,
    school_code: str | None = None,
    x_school_code: str | None = None,
) -> uuid.UUID:
    """
    İsteğin üzerinde çalışacağı okulu (tenant) belirler.

    Öncelik sırası kasıtlıdır ve çapraz kiracı erişimini engeller:
    1. Doğrulanmış JWT bağlamındaki tenant HER ZAMAN kazanır. Okul yöneticisi
       kendi okulundan başkasını hedefleyemez; istemciden gelen `school_code`
       veya `X-School-Code` bu durumda tamamen yok sayılır.
    2. Yalnızca tenant'sız süperadmin bağlamında `school_code` / `X-School-Code`
       ile okul seçilebilir.
    3. Hiçbiri yoksa fail-closed: `require_tenant_id()` 403 verir.
    """
    tenant_id = get_current_tenant_id()
    if tenant_id:
        return tenant_id

    effective_code = school_code or x_school_code
    if is_superadmin() and effective_code:
        res = await db.execute(
            select(Tenant).where(
                Tenant.code == effective_code.strip().upper(),
                Tenant.is_deleted.is_(False),
            )
        )
        tenant = res.scalars().first()
        if not tenant:
            raise NotFoundError("Belirtilen kod ile okul bulunamadı.")
        return tenant.id

    return require_tenant_id()


async def resolve_tenant(
    db: AsyncSession,
    school_code: str | None = None,
    x_school_code: str | None = None,
) -> Tenant:
    """`resolve_tenant_id` ile aynı kuralları uygular, Tenant nesnesini döndürür."""
    tenant_id = await resolve_tenant_id(db, school_code, x_school_code)
    res = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
    tenant = res.scalars().first()
    if not tenant:
        raise NotFoundError("Okul bilgisi bulunamadı.")
    return tenant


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
    school_code: str | None = Query(default=None),
    x_school_code: str | None = Header(default=None, alias="X-School-Code"),
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    tenant_id = await resolve_tenant_id(db, school_code, x_school_code)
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
    school_code: str | None = Query(default=None),
    x_school_code: str | None = Header(default=None, alias="X-School-Code"),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = await resolve_tenant_id(db, school_code, x_school_code)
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
    school_code: str | None = Query(default=None),
    x_school_code: str | None = Header(default=None, alias="X-School-Code"),
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    tenant_id = await resolve_tenant_id(db, school_code, x_school_code)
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
    school_code: str | None = Query(default=None),
    x_school_code: str | None = Header(default=None, alias="X-School-Code"),
    db: AsyncSession = Depends(get_db),
) -> Any:
    from app.models.tenant import Tenant
    from app.models.user import ParentStudentLink

    tenant_id = await resolve_tenant_id(db, school_code, x_school_code)

    stmt = select(User).where(User.tenant_id == tenant_id, User.is_deleted.is_(False))
    if role and role != "all":
        stmt = stmt.where(User.role == role)
    res = await db.execute(stmt.order_by(User.full_name))
    users = res.scalars().all()

    if role == "all":
        students = []
        teachers = []
        parents = []
        for u in users:
            if u.role == "student":
                sp = u.student_profile
                students.append({
                    "id": str(u.id),
                    "student_id": str(u.id),
                    "full_name": u.full_name,
                    "email": u.email or "",
                    "student_number": sp.student_number if sp else (u.username or ""),
                    "grade": f"{sp.grade_level}. Sınıf" if sp else "12. Sınıf",
                    "class_name": (sp.branch.name if (sp and sp.branch) else "12-A"),
                    "role": "student",
                    "is_active": u.is_active,
                    "created_at": u.created_at.isoformat() if u.created_at else "",
                })
            elif u.role == "teacher":
                tp = u.teacher_profile
                teachers.append({
                    "id": str(u.id),
                    "teacher_id": str(u.id),
                    "full_name": u.full_name,
                    "email": u.email or "",
                    "branch": tp.branch_name if tp else "Matematik",
                    "title": tp.title if tp else "Öğretmen",
                    "role": "teacher",
                    "is_active": u.is_active,
                    "created_at": u.created_at.isoformat() if u.created_at else "",
                })
            elif u.role == "parent":
                st_link_stmt = select(ParentStudentLink).where(
                    ParentStudentLink.parent_user_id == u.id,
                    ParentStudentLink.tenant_id == tenant_id,
                )
                link_res = await db.execute(st_link_stmt)
                link = link_res.scalars().first()
                st_name = ""
                st_num = ""
                if link:
                    st_user_res = await db.execute(select(User).where(User.id == link.student_user_id))
                    st_u = st_user_res.scalars().first()
                    if st_u:
                        st_name = st_u.full_name
                        if st_u.student_profile:
                            st_num = st_u.student_profile.student_number
                parents.append({
                    "id": str(u.id),
                    "parent_id": str(u.id),
                    "full_name": u.full_name,
                    "email": u.email or "",
                    "phone": u.phone_number or (u.username or ""),
                    "student_number": st_num,
                    "student_name": st_name,
                    "role": "parent",
                    "is_active": u.is_active,
                    "created_at": u.created_at.isoformat() if u.created_at else "",
                })
        return {
            "students": students,
            "teachers": teachers,
            "parents": parents,
            "users": [
                {
                    "id": str(u.id),
                    "full_name": u.full_name,
                    "email": u.email,
                    "username": u.username,
                    "role": u.role,
                    "is_active": u.is_active,
                }
                for u in users
            ],
        }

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
    school_code: str | None = Query(default=None),
    x_school_code: str | None = Header(default=None, alias="X-School-Code"),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = await resolve_tenant_id(db, school_code, x_school_code)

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
    school_code: str | None = Query(default=None),
    x_school_code: str | None = Header(default=None, alias="X-School-Code"),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    tenant_id = await resolve_tenant_id(db, school_code, x_school_code)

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

    tenant = await resolve_tenant(db, school_code)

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
            "students_count": s_count or 0,
            "teachers_count": t_count or 0,
            "parents_count": p_count or 0,
            "classes_count": b_count or 0,
            "total_users": (s_count or 0) + (t_count or 0) + (p_count or 0),
            "classes": ["12-A"],
        },
    }


@router.post("/students", summary="Frontend Doğrudan Öğrenci Ekle")
async def create_student_direct(
    req: StudentDirectCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.models.tenant import Tenant

    tenant_id = await resolve_tenant_id(db, req.school_code)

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

    tenant_id = await resolve_tenant_id(db, req.school_code)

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

    tenant_id = await resolve_tenant_id(db, req.school_code)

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


# ---------------------------------------------------------------------- Ders Programı & Saat Yönetimi
class SchoolTimeConfigRequest(BaseModel):
    school_code: str | None = None
    name: str = "Standart Çizelge"
    start_hour: str = Field(default="09:00", description="HH:MM formatı (örn: 09:00)")
    end_hour: str = Field(default="18:00", description="HH:MM formatı (örn: 18:00)")
    lesson_duration_min: int = Field(default=45, ge=20, le=120)
    break_duration_min: int = Field(default=15, ge=5, le=60)
    lunch_break_duration_min: int = Field(default=45, ge=15, le=120)
    daily_lesson_count: int = Field(default=9, ge=4, le=14)


class ScheduleCellRequest(BaseModel):
    school_code: str | None = None
    branch_id: uuid.UUID | None = None
    day_of_week: int = Field(ge=1, le=7)
    slot_number: int = Field(ge=1, le=14)
    subject_name: str
    teacher_name: str | None = None
    classroom: str | None = "Derslik 12-A"
    lesson_type: str = Field(default="lecture", pattern="^(lecture|study|exam|lab)$")
    color: str | None = "indigo"
    notes: str | None = None


@router.get("/schedule", summary="Okul Ders Programı ve Saat Çizelgesi")
async def get_admin_schedule(
    school_code: str | None = Query(default=None),
    branch_id: uuid.UUID | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.models.tenant import Tenant
    from app.models.branch import Branch
    from app.models.time import SchoolTimeConfig, LessonTimeSlot
    from app.models.teacher_records import BranchSchedule
    from app.core.context import get_current_tenant_id

    if not isinstance(branch_id, (str, uuid.UUID)):
        branch_id = None
    if not isinstance(school_code, str):
        school_code = None

    # Normal kullanıcıda JWT tenant_id kazanır; yalnızca superadmin school_code ile hedef seçebilir.
    tenant_id = await resolve_tenant_id(db, school_code)

    branches_res = await db.execute(select(Branch).where(Branch.tenant_id == tenant_id).order_by(Branch.grade_level.desc(), Branch.name))
    branches = branches_res.scalars().all()

    target_branch = None
    if branch_id:
        target_branch = next((b for b in branches if b.id == branch_id), None)
    if not target_branch and branches:
        target_branch = branches[0]

    stc_stmt = select(SchoolTimeConfig).where(SchoolTimeConfig.tenant_id == tenant_id)
    stc_res = await db.execute(stc_stmt)
    time_config = stc_res.scalars().first()

    slots_data = []
    if time_config:
        slots_stmt = select(LessonTimeSlot).where(LessonTimeSlot.config_id == time_config.id).order_by(LessonTimeSlot.slot_number)
        slots_res = await db.execute(slots_stmt)
        for s in slots_res.scalars().all():
            slots_data.append({
                "slot_number": s.slot_number,
                "start_time": s.start_time.strftime("%H:%M") if hasattr(s.start_time, "strftime") else str(s.start_time)[:5],
                "end_time": s.end_time.strftime("%H:%M") if hasattr(s.end_time, "strftime") else str(s.end_time)[:5],
                "label": s.label or f"{s.slot_number}. Ders",
            })

    schedule_items = []
    matrix: dict[str, dict[str, Any]] = {str(d): {} for d in range(1, 8)}

    if target_branch:
        bs_stmt = (
            select(BranchSchedule)
            .where(BranchSchedule.branch_id == target_branch.id)
            .order_by(BranchSchedule.day_of_week, BranchSchedule.slot_number)
        )
        bs_res = await db.execute(bs_stmt)
        for item in bs_res.scalars().all():
            entry = {
                "id": str(item.id),
                "day_of_week": item.day_of_week,
                "slot_number": item.slot_number,
                "subject_name": item.custom_subject_name or "Ders",
                "teacher_name": item.custom_teacher_name or "Öğretmen",
                "classroom": item.classroom or "Derslik",
                "lesson_type": item.lesson_type or "lecture",
                "color": item.color or "indigo",
                "notes": item.notes or "",
            }
            schedule_items.append(entry)
            matrix[str(item.day_of_week)][str(item.slot_number)] = entry

    return {
        "status": "success",
        "branch": {
            "id": str(target_branch.id) if target_branch else "",
            "name": target_branch.name if target_branch else "12-A",
            "grade_level": target_branch.grade_level if target_branch else 12,
        },
        "branches": [{"id": str(b.id), "name": b.name, "grade_level": b.grade_level} for b in branches],
        "time_config": {
            "start_hour": time_config.start_hour if time_config else "09:00",
            "end_hour": time_config.end_hour if time_config else "18:00",
            "lesson_duration_min": time_config.lesson_duration_min if time_config else 45,
            "break_duration_min": time_config.break_duration_min if time_config else 15,
            "lunch_break_duration_min": time_config.lunch_break_duration_min if time_config else 45,
            "daily_lesson_count": time_config.daily_lesson_count if time_config else len(slots_data),
        },
        "time_slots": slots_data,
        "days": [
            {"day_number": 1, "name": "Pazartesi", "short": "Pzt", "is_weekend": False},
            {"day_number": 2, "name": "Salı", "short": "Sal", "is_weekend": False},
            {"day_number": 3, "name": "Çarşamba", "short": "Çar", "is_weekend": False},
            {"day_number": 4, "name": "Perşembe", "short": "Per", "is_weekend": False},
            {"day_number": 5, "name": "Cuma", "short": "Cum", "is_weekend": False},
            {"day_number": 6, "name": "Cumartesi", "short": "Cmt", "is_weekend": True},
            {"day_number": 7, "name": "Pazar", "short": "Paz", "is_weekend": True},
        ],
        "schedule": schedule_items,
        "matrix": matrix,
    }


@router.post("/schedule/time-config", summary="Okul Ders Saatlerini Güncelle")
async def update_school_time_config(
    req: SchoolTimeConfigRequest,
    x_school_code: str | None = Header(default=None, alias="X-School-Code"),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from datetime import datetime, timedelta
    from app.models.tenant import Tenant
    from app.models.time import SchoolTimeConfig, LessonTimeSlot
    from app.core.context import get_current_tenant_id

    tenant_id = await resolve_tenant_id(db, getattr(req, "school_code", None), x_school_code)

    if not tenant_id:
        raise NotFoundError("Okul bilgisi bulunamadı.")

    stc_stmt = select(SchoolTimeConfig).where(SchoolTimeConfig.tenant_id == tenant_id)
    stc_res = await db.execute(stc_stmt)
    time_config = stc_res.scalars().first()

    if not time_config:
        time_config = SchoolTimeConfig(
            tenant_id=tenant_id,
            name=req.name,
            start_hour=req.start_hour,
            end_hour=req.end_hour,
            lesson_duration_min=req.lesson_duration_min,
            break_duration_min=req.break_duration_min,
            lunch_break_duration_min=req.lunch_break_duration_min,
            daily_lesson_count=req.daily_lesson_count,
        )
        db.add(time_config)
        await db.flush()
    else:
        time_config.name = req.name
        time_config.start_hour = req.start_hour
        time_config.end_hour = req.end_hour
        time_config.lesson_duration_min = req.lesson_duration_min
        time_config.break_duration_min = req.break_duration_min
        time_config.lunch_break_duration_min = req.lunch_break_duration_min
        time_config.daily_lesson_count = req.daily_lesson_count

    # Eski slotları temizle ve yeniden üret
    del_stmt = select(LessonTimeSlot).where(LessonTimeSlot.config_id == time_config.id)
    del_res = await db.execute(del_stmt)
    for old_slot in del_res.scalars().all():
        await db.delete(old_slot)
    await db.flush()

    start_dt = datetime.strptime(req.start_hour, "%H:%M")
    current_dt = start_dt
    lunch_after_lesson = req.daily_lesson_count // 2

    for i in range(1, req.daily_lesson_count + 1):
        slot_start = current_dt.time()
        slot_end_dt = current_dt + timedelta(minutes=req.lesson_duration_min)
        slot_end = slot_end_dt.time()

        slot = LessonTimeSlot(
            config_id=time_config.id,
            tenant_id=tenant_id,
            slot_number=i,
            start_time=slot_start,
            end_time=slot_end,
            label=f"{i}. Ders",
        )
        db.add(slot)

        if i == lunch_after_lesson:
            current_dt = slot_end_dt + timedelta(minutes=req.lunch_break_duration_min)
        else:
            current_dt = slot_end_dt + timedelta(minutes=req.break_duration_min)

    await db.commit()
    return {"status": "success", "message": f"{req.daily_lesson_count} derslik saat çizelgesi başarıyla güncellendi."}


@router.post("/schedule/cell", summary="Ders Programı Hücresini Güncelle")
async def update_schedule_cell(
    req: ScheduleCellRequest,
    x_school_code: str | None = Header(default=None, alias="X-School-Code"),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    from app.models.tenant import Tenant
    from app.models.branch import Branch
    from app.models.teacher_records import BranchSchedule
    from app.core.context import get_current_tenant_id

    tenant_id = await resolve_tenant_id(db, getattr(req, "school_code", None), x_school_code)

    branch_id = req.branch_id
    if not branch_id:
        b_res = await db.execute(select(Branch).where(Branch.tenant_id == tenant_id).order_by(Branch.grade_level.desc(), Branch.name))
        b = b_res.scalars().first()
        if b:
            branch_id = b.id

    if not branch_id:
        raise NotFoundError("Şube bulunamadı.")

    bs_stmt = select(BranchSchedule).where(
        BranchSchedule.tenant_id == tenant_id,
        BranchSchedule.branch_id == branch_id,
        BranchSchedule.day_of_week == req.day_of_week,
        BranchSchedule.slot_number == req.slot_number,
    )
    bs_res = await db.execute(bs_stmt)
    cell = bs_res.scalars().first()

    if not cell:
        cell = BranchSchedule(
            tenant_id=tenant_id,
            branch_id=branch_id,
            day_of_week=req.day_of_week,
            slot_number=req.slot_number,
            custom_subject_name=req.subject_name,
            custom_teacher_name=req.teacher_name or "Öğretmen",
            classroom=req.classroom or "12-A",
            lesson_type=req.lesson_type or "lecture",
            color=req.color or "indigo",
            notes=req.notes,
        )
        db.add(cell)
    else:
        cell.custom_subject_name = req.subject_name
        if req.teacher_name:
            cell.custom_teacher_name = req.teacher_name
        if req.classroom:
            cell.classroom = req.classroom
        if req.lesson_type:
            cell.lesson_type = req.lesson_type
        if req.color:
            cell.color = req.color
        if req.notes is not None:
            cell.notes = req.notes

    await db.commit()
    return {"status": "success", "message": f"{req.day_of_week}. gün {req.slot_number}. ders başarıyla kaydedildi."}
