import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Shield, Lock, Eye } from 'lucide-react';

export const metadata = {
  title: 'Gizlilik Politikası & KVKK | OLTVIA',
  description: 'OLTVIA Kişisel Verilerin Korunması, Veri Güvenliği ve Gizlilik Politikası Aydınlatma Metni',
};

export default function GizlilikPage() {
  return (
    <div className="relative min-h-screen text-slate-900 dark:text-slate-100 font-serif py-16 px-6">
      <div className="oltvia-wave fixed inset-0" aria-hidden="true" />
      <div className="relative max-w-4xl mx-auto">
        <Link 
          href="/" 
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-50 transition-colors mb-12"
        >
          <ArrowLeft className="w-4 h-4" /> Ana Sayfaya Dön
        </Link>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-2xl liquid-glass text-purple-600 dark:text-purple-300">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-slate-50 tracking-tight">Gizlilik Politikası & KVKK Metni</h1>
            <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">6698 sayılı KVKK & GDPR Uyumlu • Güncelleme: 13 Ekim 2026</p>
          </div>
        </div>

        <div className="p-8 md:p-12 rounded-3xl liquid-glass space-y-8 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2">1. Veri Sorumlusu Sıfatı</h2>
            <p>
              6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") ve Avrupa Birliği Genel Veri Koruma Tüzüğü ("GDPR") kapsamında, OLTVIA Eğitim Teknolojileri A.Ş. veri sorumlusu sıfatıyla hareket etmektedir. Kişisel verileriniz, aşağıda belirtilen amaçlar doğrultusunda hukuka ve dürüstlük kurallarına uygun şekilde işlenir.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2">2. İşlenen Kişisel Veri Kategorileri</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Kimlik & İletişim Verileri:</strong> Ad, soyad, e-posta adresi, telefon numarası, eğitim/sınıf seviyesi.</li>
              <li><strong>Pedagojik & Bilişsel Veriler:</strong> Sınav deneme netleri, soru çözüm süreleri, yanlış yapılan konu başlıkları, Sokratik yapay zeka ile yapılan soru-cevap geçmişi.</li>
              <li><strong>İşlem & Güvenlik Verileri:</strong> IP adresleri, çerez kayıtları, oturum saatleri, oturum süresi ve günlük seri (Streak) başarı kayıtları.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2">3. Verilerin İşlenme Amaçları</h2>
            <p>
              Kişisel verileriniz; her öğrenciye özel yapay zeka hedef rotası oluşturmak, zayıf konu analizleri çıkarmak, öğretmen ve veli bilgilendirme raporlarını derlemek ve platform güvenliğini sağlamak amacıyla işlenmektedir. OLTVIA, öğrenci verilerini reklam ağlarıyla asla paylaşmaz ve hiçbir ticari üçüncü tarafa satmaz.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2">4. Veri Güvenliği ve Şifreleme</h2>
            <p>
              Tüm hassas öğrenci ve kurum verileri AES-256 standardıyla veri tabanlarında şifreli saklanır. İnternet üzerinden aktarılan tüm veriler TLS 1.3 güvenlik katmanı ile korunur. Veri merkezlerimiz ISO 27001 Bilgi Güvenliği Yönetim Sistemi sertifikasyonuna sahiptir.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2">5. KVKK Madde 11 Kapsamındaki Haklarınız</h2>
            <p>
              Veri sahipleri olarak; kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, eksik veya yanlış işlenmişse düzeltilmesini isteme ve silinmesini talep etme hakkına sahipsiniz. Başvurularınızı <span className="text-slate-900 dark:text-slate-50 font-mono">kvkk@oltvia.com</span> adresine güvenli elektronik imza veya kayıtlı e-posta adresinizden iletebilirsiniz.
            </p>
          </div>
        </div>

        <div className="mt-8 text-center text-xs text-slate-700 dark:text-slate-300/60">
          © {new Date().getFullYear()} OLTVIA INC. BEYOND WHAT YOU KNOW.
        </div>
      </div>
    </div>
  );
}
