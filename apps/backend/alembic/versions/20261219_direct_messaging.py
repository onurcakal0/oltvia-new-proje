"""Öğretmen-öğrenci birebir mesajlaşma (direct_threads, direct_messages)

Revision ID: 20261219_direct_messaging
Revises: 20261208_exam_results
Create Date: 2026-12-19 12:00:00.000000
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "20261219_direct_messaging"
down_revision: Union[str, None] = "20261208_exam_results"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TABLES = ["direct_threads", "direct_messages"]


def upgrade() -> None:
    op.create_table(
        "direct_threads",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("tenant_id", sa.Uuid(), nullable=False),
        sa.Column("student_user_id", sa.Uuid(), nullable=False),
        sa.Column("teacher_user_id", sa.Uuid(), nullable=False),
        sa.Column("last_message_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_message_preview", sa.String(length=160), nullable=True),
        sa.Column("student_unread", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("teacher_unread", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["tenant_id"], ["tenants.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["student_user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["teacher_user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("tenant_id", "student_user_id", "teacher_user_id", name="uq_direct_threads_pair"),
    )
    op.create_index("ix_direct_threads_tenant_id", "direct_threads", ["tenant_id"])
    op.create_index("ix_direct_threads_student_user_id", "direct_threads", ["student_user_id"])
    op.create_index("ix_direct_threads_teacher_user_id", "direct_threads", ["teacher_user_id"])
    op.create_index("ix_direct_threads_created_at", "direct_threads", ["created_at"])
    op.create_index("ix_direct_threads_teacher_last", "direct_threads", ["teacher_user_id", "last_message_at"])
    op.create_index("ix_direct_threads_student_last", "direct_threads", ["student_user_id", "last_message_at"])

    op.create_table(
        "direct_messages",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("tenant_id", sa.Uuid(), nullable=False),
        sa.Column("thread_id", sa.Uuid(), nullable=False),
        sa.Column("sender_user_id", sa.Uuid(), nullable=True),
        sa.Column("sender_role", sa.String(length=20), nullable=False),
        sa.Column("topic", sa.String(length=120), nullable=True),
        sa.Column("body", sa.Text(), nullable=True),
        sa.Column("attachment_path", sa.String(length=500), nullable=True),
        sa.Column("attachment_kind", sa.String(length=20), nullable=True),
        sa.Column("attachment_name", sa.String(length=255), nullable=True),
        sa.Column("attachment_mime", sa.String(length=100), nullable=True),
        sa.Column("attachment_size", sa.Integer(), nullable=True),
        sa.Column("attachment_duration", sa.Integer(), nullable=True),
        sa.Column("read_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["tenant_id"], ["tenants.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["thread_id"], ["direct_threads.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["sender_user_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_direct_messages_tenant_id", "direct_messages", ["tenant_id"])
    op.create_index("ix_direct_messages_thread_id", "direct_messages", ["thread_id"])
    op.create_index("ix_direct_messages_created_at", "direct_messages", ["created_at"])
    op.create_index("ix_direct_messages_thread_created", "direct_messages", ["thread_id", "created_at"])

    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        for tbl in TABLES:
            op.execute(f"ALTER TABLE {tbl} ENABLE ROW LEVEL SECURITY;")
            op.execute(f"ALTER TABLE {tbl} FORCE ROW LEVEL SECURITY;")
            op.execute(f"""
                CREATE POLICY {tbl}_tenant_isolation_policy ON {tbl}
                FOR ALL
                USING (
                    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
                    OR current_setting('app.is_superadmin', true) = 'true'
                )
                WITH CHECK (
                    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
                    OR current_setting('app.is_superadmin', true) = 'true'
                );
            """)


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        for tbl in TABLES:
            op.execute(f"DROP POLICY IF EXISTS {tbl}_tenant_isolation_policy ON {tbl};")
    op.drop_table("direct_messages")
    op.drop_table("direct_threads")
