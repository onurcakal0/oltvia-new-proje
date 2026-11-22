"""
OLTVIA — Rol Tabanlı Yetki ve İzin Denetim Testleri (RBAC Tests).
"""

from __future__ import annotations

import unittest
import uuid
from app.core.context import RequestContext, request_context
from app.core.exceptions import PermissionDeniedError
from app.core.permissions import require_roles


class TestRBACPermissions(unittest.IsolatedAsyncioTestCase):
    async def test_01_student_cannot_access_teacher_endpoint(self) -> None:
        """Öğrenci rolündeki kullanıcı, öğretmen veya idare yetkisi gerektiren fonksiyona erişemez."""
        dependency = require_roles("teacher", "school_admin")
        ctx = RequestContext(
            tenant_id=uuid.uuid4(),
            user_id=uuid.uuid4(),
            role="student",
        )
        with request_context(ctx):
            with self.assertRaises(PermissionDeniedError):
                dependency()

    async def test_02_teacher_cannot_access_superadmin_endpoint(self) -> None:
        """Öğretmen rolündeki kullanıcı superadmin endpoint'ine erişemez."""
        dependency = require_roles("superadmin")
        ctx = RequestContext(
            tenant_id=uuid.uuid4(),
            user_id=uuid.uuid4(),
            role="teacher",
        )
        with request_context(ctx):
            with self.assertRaises(PermissionDeniedError):
                dependency()

    async def test_03_superadmin_allowed_on_restricted_endpoints(self) -> None:
        """Süper yönetici superadmin korumalı endpoint'e başarıyla erişir."""
        dependency = require_roles("superadmin")
        ctx = RequestContext(
            tenant_id=None,
            user_id=uuid.uuid4(),
            role="superadmin",
        )
        with request_context(ctx):
            result = dependency()
            self.assertIsNone(result)


if __name__ == "__main__":
    unittest.main()
