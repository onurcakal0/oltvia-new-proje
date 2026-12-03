"""Baseline (boş) — eski prototip 'users' tablosu kaldırıldı

Revision ID: 720a0de382ec
Revises:
Create Date: 2026-10-06 23:07:00.963580

NEDEN BOŞ:
Bu revizyon başlangıçta `users` tablosunu `Integer` birincil anahtarla oluşturan bir
prototipti (tenants tablosu, UUID anahtarlar ve RLS yoktu). Onu izleyen
`20261121_prod_rls` revizyonu ise şemanın tamamını — `users` dahil — `Uuid`
birincil anahtarlarla sıfırdan kuruyor. İki revizyon aynı tabloyu oluşturduğu için
`alembic upgrade head` PostgreSQL'de `DuplicateTable` hatasıyla düşüyordu.

Çözüm olarak bu revizyon boş bir baseline'a dönüştürüldü: revizyon zinciri korunur
(bu kimlikle damgalanmış veritabanları geçerli kalır), gerçek şema tek bir yerden,
`20261121_prod_rls` tarafından kurulur.

DİKKAT: Eski sürümü GERÇEKTEN uygulanmış bir veritabanında `Integer` anahtarlı
artık bir `users` tablosu kalmış olabilir. Böyle bir veritabanında `upgrade head`
çalıştırmadan önce o tablo elle kaldırılmalıdır (prototip verisi taşınamaz).
"""
from typing import Sequence, Union

# revision identifiers, used by Alembic.
revision: str = '720a0de382ec'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Boş baseline — şema 20261121_prod_rls tarafından kurulur."""
    pass


def downgrade() -> None:
    """Boş baseline — geri alınacak bir şey yok."""
    pass
