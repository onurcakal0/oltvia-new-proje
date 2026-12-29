"""
OLTVIA — Modeller Paketi Dışa Aktarımı.

Tüm SQLAlchemy modellerini merkezi olarak toplar ve Alembic / Session
tarafından otomatik keşfedilmesini sağlar.
"""

from app.models.base import (
    Base,
    SoftDeleteMixin,
    TenantOptionalMixin,
    TenantScopedMixin,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)
from app.models.tenant import Tenant
from app.models.user import (
    ParentProfile,
    ParentStudentLink,
    StudentProfile,
    TeacherProfile,
    User,
)
from app.models.branch import Branch, BranchTeacherAssignment
from app.models.curriculum import (
    CurriculumTopic,
    CurriculumUnit,
    LearningOutcome,
    Subject,
)
from app.models.time import AcademicTerm, LessonTimeSlot, SchoolTimeConfig
from app.models.ui_stream import StreamCalculationRule, UIThemeConfig
from app.models.settings_permissions import Permission, RolePermission, SystemSetting
from app.models.student_records import (
    StudentDailyProgress,
    StudentGoal,
    StudentPDRRecord,
    StudentPersonalSchedule,
    StudentProfileProgress,
    StudentProgressFeedback,
    StudentStudySession,
)
from app.models.teacher_records import (
    Announcement,
    AnnouncementRead,
    BranchSchedule,
    Homework,
    HomeworkSubmission,
    ParentMeetingAnalysis,
    TaskAssignment,
    TaskSubmission,
    TeacherCurriculumTracking,
    TeacherDuty,
)
from app.models.notification import Notification
from app.models.exam_records import (
    SchoolExam,
    SchoolExamResult,
    TrialExam,
    TrialExamResult,
    TrialExamSectionResult,
    TrialExamTopicStat,
)
from app.models.parent_records import ParentFinancialRecord, SchoolExamCalendar
from app.models.chat import ChatConversation, ChatMessage
from app.models.audit import ActivityAuditLog
from app.models.messaging import DirectMessage, DirectThread
from app.models.user_state import UserStateEntry

__all__ = [
    "Base",
    "UUIDPrimaryKeyMixin",
    "TimestampMixin",
    "SoftDeleteMixin",
    "TenantScopedMixin",
    "TenantOptionalMixin",
    "Tenant",
    "User",
    "StudentProfile",
    "TeacherProfile",
    "ParentProfile",
    "ParentStudentLink",
    "Branch",
    "BranchTeacherAssignment",
    "Subject",
    "CurriculumUnit",
    "CurriculumTopic",
    "LearningOutcome",
    "AcademicTerm",
    "SchoolTimeConfig",
    "LessonTimeSlot",
    "UIThemeConfig",
    "StreamCalculationRule",
    "Permission",
    "RolePermission",
    "SystemSetting",
    "StudentDailyProgress",
    "StudentPersonalSchedule",
    "StudentGoal",
    "StudentProfileProgress",
    "StudentPDRRecord",
    "StudentStudySession",
    "StudentProgressFeedback",
    "TeacherCurriculumTracking",
    "BranchSchedule",
    "TeacherDuty",
    "Homework",
    "HomeworkSubmission",
    "TaskAssignment",
    "TaskSubmission",
    "ParentMeetingAnalysis",
    "Announcement",
    "AnnouncementRead",
    "SchoolExamCalendar",
    "ParentFinancialRecord",
    "ChatConversation",
    "ChatMessage",
    "ActivityAuditLog",
    "SchoolExam",
    "SchoolExamResult",
    "TrialExam",
    "TrialExamResult",
    "TrialExamSectionResult",
    "TrialExamTopicStat",
    "DirectThread",
    "DirectMessage",
    "UserStateEntry",
]
