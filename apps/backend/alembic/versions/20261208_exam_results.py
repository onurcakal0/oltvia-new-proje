"""Sınav sonuçları: okul yazılı/performans notları + TYT/AYT deneme analizi

Revision ID: 20261208_exam_results
Revises: 20261121_prod_rls
Create Date: 2026-12-08 15:50:00.000000

Eklenen tablolar (hepsi tenant-scoped, PostgreSQL'de RLS'e tabi):
  school_exams, school_exam_results,
  trial_exams, trial_exam_results, trial_exam_section_results,
  trial_exam_topic_stats
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "20261208_exam_results"
down_revision: Union[str, None] = "20261121_prod_rls"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

NEW_TENANT_SCOPED_TABLES = [
    "school_exams",
    "school_exam_results",
    "trial_exams",
    "trial_exam_results",
    "trial_exam_section_results",
    "trial_exam_topic_stats",
]


def upgrade() -> None:
    # ---------------------------------------------------------------- okul sınavları
    op.create_table(
        "school_exams",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("tenant_id", sa.Uuid(), nullable=False),
        sa.Column("branch_id", sa.Uuid(), nullable=False),
        sa.Column("subject_id", sa.Uuid(), nullable=True),
        sa.Column("subject_name", sa.String(length=120), nullable=False),
        sa.Column("academic_year", sa.String(length=20), nullable=False, server_default="2026-2027"),
        sa.Column("term", sa.Integer(), nullable=False),
        sa.Column("exam_type", sa.String(length=20), nullable=False),
        sa.Column("sequence", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("title", sa.String(length=160), nullable=True),
        sa.Column("exam_date", sa.Date(), nullable=True),
        sa.Column("max_score", sa.Integer(), nullable=False, server_default="100"),
        sa.Column("teacher_user_id", sa.Uuid(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["tenant_id"], ["tenants.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["branch_id"], ["branches.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["subject_id"], ["subjects.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["teacher_user_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "tenant_id", "branch_id", "subject_name", "academic_year", "term", "exam_type", "sequence",
            name="uq_school_exams_slot",
        ),
    )
    op.create_index("ix_school_exams_tenant_id", "school_exams", ["tenant_id"])
    op.create_index("ix_school_exams_branch_id", "school_exams", ["branch_id"])
    op.create_index("ix_school_exams_subject_name", "school_exams", ["subject_name"])
    op.create_index("ix_school_exams_branch_term", "school_exams", ["branch_id", "academic_year", "term"])

    op.create_table(
        "school_exam_results",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("tenant_id", sa.Uuid(), nullable=False),
        sa.Column("exam_id", sa.Uuid(), nullable=False),
        sa.Column("student_user_id", sa.Uuid(), nullable=False),
        sa.Column("score", sa.Float(), nullable=True),
        sa.Column("is_absent", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("note", sa.String(length=255), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["tenant_id"], ["tenants.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["exam_id"], ["school_exams.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["student_user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("exam_id", "student_user_id", name="uq_school_exam_results_student"),
    )
    op.create_index("ix_school_exam_results_tenant_id", "school_exam_results", ["tenant_id"])
    op.create_index("ix_school_exam_results_exam_id", "school_exam_results", ["exam_id"])
    op.create_index("ix_school_exam_results_student", "school_exam_results", ["student_user_id"])

    # ---------------------------------------------------------------- denemeler
    op.create_table(
        "trial_exams",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("tenant_id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("exam_type", sa.String(length=10), nullable=False),
        sa.Column("publisher", sa.String(length=120), nullable=True),
        sa.Column("exam_date", sa.Date(), nullable=False),
        sa.Column("academic_year", sa.String(length=20), nullable=False, server_default="2026-2027"),
        sa.Column("participant_count_country", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["tenant_id"], ["tenants.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_trial_exams_tenant_id", "trial_exams", ["tenant_id"])
    op.create_index("ix_trial_exams_exam_type", "trial_exams", ["exam_type"])
    op.create_index("ix_trial_exams_exam_date", "trial_exams", ["exam_date"])
    op.create_index("ix_trial_exams_tenant_type_date", "trial_exams", ["tenant_id", "exam_type", "exam_date"])

    op.create_table(
        "trial_exam_results",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("tenant_id", sa.Uuid(), nullable=False),
        sa.Column("trial_exam_id", sa.Uuid(), nullable=False),
        sa.Column("student_user_id", sa.Uuid(), nullable=False),
        sa.Column("branch_id", sa.Uuid(), nullable=True),
        sa.Column("total_net", sa.Float(), nullable=False, server_default="0"),
        sa.Column("score", sa.Float(), nullable=True),
        sa.Column("rank_class", sa.Integer(), nullable=True),
        sa.Column("rank_class_total", sa.Integer(), nullable=True),
        sa.Column("rank_school", sa.Integer(), nullable=True),
        sa.Column("rank_school_total", sa.Integer(), nullable=True),
        sa.Column("rank_district", sa.Integer(), nullable=True),
        sa.Column("rank_district_total", sa.Integer(), nullable=True),
        sa.Column("rank_province", sa.Integer(), nullable=True),
        sa.Column("rank_province_total", sa.Integer(), nullable=True),
        sa.Column("rank_country", sa.Integer(), nullable=True),
        sa.Column("rank_country_total", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["tenant_id"], ["tenants.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["trial_exam_id"], ["trial_exams.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["student_user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["branch_id"], ["branches.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("trial_exam_id", "student_user_id", name="uq_trial_exam_results_student"),
    )
    op.create_index("ix_trial_exam_results_tenant_id", "trial_exam_results", ["tenant_id"])
    op.create_index("ix_trial_exam_results_trial_exam_id", "trial_exam_results", ["trial_exam_id"])
    op.create_index("ix_trial_exam_results_branch_id", "trial_exam_results", ["branch_id"])
    op.create_index("ix_trial_exam_results_student", "trial_exam_results", ["student_user_id"])

    op.create_table(
        "trial_exam_section_results",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("tenant_id", sa.Uuid(), nullable=False),
        sa.Column("result_id", sa.Uuid(), nullable=False),
        sa.Column("section_code", sa.String(length=40), nullable=False),
        sa.Column("section_name", sa.String(length=120), nullable=False),
        sa.Column("total_questions", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("correct_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("wrong_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("blank_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("class_avg_net", sa.Float(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["tenant_id"], ["tenants.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["result_id"], ["trial_exam_results.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("result_id", "section_code", name="uq_trial_section_results_section"),
    )
    op.create_index("ix_trial_exam_section_results_tenant_id", "trial_exam_section_results", ["tenant_id"])
    op.create_index("ix_trial_exam_section_results_result_id", "trial_exam_section_results", ["result_id"])

    op.create_table(
        "trial_exam_topic_stats",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("tenant_id", sa.Uuid(), nullable=False),
        sa.Column("result_id", sa.Uuid(), nullable=False),
        sa.Column("section_code", sa.String(length=40), nullable=False),
        sa.Column("section_name", sa.String(length=120), nullable=False),
        sa.Column("topic_id", sa.Uuid(), nullable=True),
        sa.Column("topic_name", sa.String(length=255), nullable=False),
        sa.Column("outcome_id", sa.Uuid(), nullable=True),
        sa.Column("outcome_code", sa.String(length=50), nullable=True),
        sa.Column("outcome_description", sa.Text(), nullable=True),
        sa.Column("total_questions", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("correct_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("wrong_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("blank_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["tenant_id"], ["tenants.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["result_id"], ["trial_exam_results.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["topic_id"], ["curriculum_topics.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["outcome_id"], ["learning_outcomes.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_trial_exam_topic_stats_tenant_id", "trial_exam_topic_stats", ["tenant_id"])
    op.create_index("ix_trial_exam_topic_stats_result_id", "trial_exam_topic_stats", ["result_id"])
    op.create_index("ix_trial_exam_topic_stats_section_code", "trial_exam_topic_stats", ["section_code"])
    op.create_index("ix_trial_topic_stats_result_section", "trial_exam_topic_stats", ["result_id", "section_code"])

    # ---------------------------------------------------------------- RLS
    # Mevcut tablolarla aynı politika: tenant_id eşleşmesi veya süperadmin.
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        for tbl in NEW_TENANT_SCOPED_TABLES:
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
        for tbl in NEW_TENANT_SCOPED_TABLES:
            op.execute(f"DROP POLICY IF EXISTS {tbl}_tenant_isolation_policy ON {tbl};")

    for tbl in (
        "trial_exam_topic_stats",
        "trial_exam_section_results",
        "trial_exam_results",
        "trial_exams",
        "school_exam_results",
        "school_exams",
    ):
        op.drop_table(tbl)
