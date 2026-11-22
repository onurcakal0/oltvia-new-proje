"""
OLTVIA — Alan Bazlı Şifreleme ve AAD Doğrulama Testleri (Field Encryption Tests).

* AES-256-GCM / HMAC-SHA256 Authenticated Encryption.
* AAD (Tenant ID + Record ID + Sütun Adı) Kriptografik Kilidi:
  Veri başka bir satıra veya başka bir okula taşınırsa şifre çözülemez (Fail-Closed).
"""

from __future__ import annotations

import unittest
import uuid
from app.core.security import (
    FieldDecryptionError,
    build_aad,
    field_encryptor,
)


class TestFieldEncryption(unittest.IsolatedAsyncioTestCase):
    def test_01_encrypt_and_decrypt_with_matching_aad(self) -> None:
        """Eşleşen AAD ile şifrelenen hassas PDR notu başarıyla çözülür."""
        tenant_id = uuid.uuid4()
        record_id = uuid.uuid4()
        field_name = "encrypted_notes"
        plaintext = "Öğrenci sınav kaygısı yaşamakta, haftalık 2 seans takip önerildi."

        aad = build_aad(tenant_id=tenant_id, record_id=record_id, field=field_name)
        ciphertext = field_encryptor.encrypt(plaintext, aad=aad)

        self.assertTrue(ciphertext.startswith("enc:"))
        self.assertNotIn(plaintext, ciphertext)

        decrypted = field_encryptor.decrypt(ciphertext, aad=aad)
        self.assertEqual(decrypted, plaintext)

    def test_02_decrypt_fails_with_different_tenant_aad(self) -> None:
        """A okulunda şifrelenen veri, B okulu bağlamında çözülmeye çalışıldığında çöker."""
        tenant_a = uuid.uuid4()
        tenant_b = uuid.uuid4()
        record_id = uuid.uuid4()
        plaintext = "Gizli psikolojik değerlendirme."

        aad_a = build_aad(tenant_id=tenant_a, record_id=record_id, field="encrypted_notes")
        ciphertext = field_encryptor.encrypt(plaintext, aad=aad_a)

        # Farklı tenant AAD'si ile çözme denemesi
        aad_b = build_aad(tenant_id=tenant_b, record_id=record_id, field="encrypted_notes")
        with self.assertRaises(FieldDecryptionError):
            field_encryptor.decrypt(ciphertext, aad=aad_b)

    def test_03_decrypt_fails_with_different_record_id(self) -> None:
        """Aynı okulda olsa bile başka bir satırın (record_id) AAD'si ile çözülemez."""
        tenant_id = uuid.uuid4()
        rec_1 = uuid.uuid4()
        rec_2 = uuid.uuid4()
        plaintext = "Öğrenci görüşme detayı."

        aad_1 = build_aad(tenant_id=tenant_id, record_id=rec_1, field="encrypted_notes")
        ciphertext = field_encryptor.encrypt(plaintext, aad=aad_1)

        aad_2 = build_aad(tenant_id=tenant_id, record_id=rec_2, field="encrypted_notes")
        with self.assertRaises(FieldDecryptionError):
            field_encryptor.decrypt(ciphertext, aad=aad_2)


if __name__ == "__main__":
    unittest.main()
