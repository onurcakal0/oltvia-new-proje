import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Shield, FileCheck, Lock } from 'lucide-react';

export const metadata = {
  title: 'Şartlar ve Koşullar | OLTVIA',
  description: 'OLTVIA Abonelik, Ödeme ve Hizmet Esasları Şartlar ve Koşullar Sözleşmesi',
};

export default function SartlarVeKosullarPage() {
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
            <FileCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-slate-50 tracking-tight">Şartlar ve Koşullar</h1>
            <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">Abonelik & Hizmet Esasları • Yürürlük Tarihi: 13 Ekim 2026</p>
          </div>
        </div>

        <div className="p-8 md:p-12 rounded-3xl liquid-glass space-y-8 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2">1. Abonelik Paketleri ve Faturalandırma</h2>
            <p>
              OLTVIA; bireysel öğrencilere özel aylık ve yıllık B2C planlar ile eğitim kurumları, okullar ve kurs merkezleri için çok kullanıcılı B2B lisanslama paketleri sunar. Abonelik ücretleri kredi kartı veya banka transferi ile peşin tahsil edilir. Otomatik yenilenen aboneliklerde ücret kesintisi dönem başında gerçekleşir.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2">2. Cayma Hakkı ve Dijital İçerik İade Esasları</h2>
            <p>
              6502 sayılı Tüketicinin Korunması Hakkında Kanun uyarınca; anında ifa edilen dijital hizmetler ve yapay zeka destekli yazılımlar kapsamında kullanıcı platformu aktif olarak kullanmaya başladıktan sonra cayma hakkı istisna kapsamındadır. Bununla birlikte, teknik arızalardan kaynaklanan ve 72 saat içinde çözülemeyen durumlarda kullanıcıya orantılı ücret iadesi sağlanır.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2">3. Yapay Zeka Çıktıları ve Pedagojik Sorumluluk Sınırı</h2>
            <p>
              OLTVIA'nın Sokratik Yapay Zeka mentörü, öğrencinin soru çözme hızını, kavram kavrayışını ve çalışma disiplinini desteklemek üzere tasarlanmış ileri düzey bir pedagojik rehberdir. Yapay zekanın sağladığı yönlendirmeler resmi sınav başarısını doğrudan garanti eden hukuki bir taahhüt niteliğinde değildir.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2">4. Mücbir Sebepler ve Sorumluluk Sınırı</h2>
            <p>
              Doğal afetler, siber saldırılar, altyapı sağlayıcılarından kaynaklanan küresel internet kesintileri gibi mücbir sebeplerden ötürü meydana gelebilecek aksaklıklardan OLTVIA sorumlu tutulamaz.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2">5. Yetkili Yargı Mercii</h2>
            <p>
              İşbu sözleşmenin uygulanmasından ve yorumlanmasından doğacak her türlü hukuki ihtilafta Türk Hukuku geçerli olup, İstanbul (Çağlayan) Mahkemeleri ve İcra Daireleri yetkilidir.
            </p>
          </div>
        </div>

        <div className="mt-8 text-center text-xs text-slate-700 dark:text-slate-300/60">
          © {new Date().getFullYear()} OLTVIA INC. TÜM HAKLARI SAKLIDIR.
        </div>
      </div>
    </div>
  );
}
