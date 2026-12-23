"use client";
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { EASE, Rise } from './motion';

const FAQ = [
              {
                q: "OLTVIA'nın klasik soru çözüm uygulamalarından farkı nedir?",
                a: "Geleneksel uygulamalar genellikle sorunun hazır çözüm videosunu veya doğrudan cevabını gösterir; bu da ezbere ve pasif öğrenmeye yol açar. OLTVIA ise Sokratik yöntem uygular: Sorunun cevabını doğrudan vermez, öğrencinin takıldığı adımı tespit ederek yönlendirici sorular, ipuçları ve görsel analojilerle doğru cevaba kendisinin ulaşmasını sağlar."
              },
              {
                q: "Sokratik Yapay Zeka mentörü hangi dersleri ve sınavları kapsar?",
                a: "Sokratik Mentör; YKS (TYT & AYT), LGS ve lise ara sınıflarının tüm Matematik, Geometri, Fizik, Kimya, Biyoloji, Türkçe/Edebiyat ve Sosyal Bilimler müfredatlarını kapsar. MEB ve ÖSYM kazanımlarına tam uyumlu olarak sürekli güncellenir."
              },
              {
                q: "Hedef rotası ve 'Sıfır Sapma' analizi nasıl hesaplanır?",
                a: "Platform, çözdüğünüz her sorunun harcadığı süreyi, yanlış yapılan konulardaki bilişsel haritayı ve hedeflediğiniz üniversite/bölümün taban net verilerini işler. 'Sıfır Sapma' motoru, sizi hedefinize ulaştıracak haftalık net gelişim eğrisini hesaplar ve saptığınız anda rotanızı yeniden optimize eder."
              },
              {
                q: "Öğretmenler ve Kurumlar OLTVIA'yı nasıl entegre edebilir?",
                a: "Kurumsal panel sayesinde okullar ve kurs merkezleri tüm sınıfların konu bazlı başarı oranlarını, bilişsel zayıf noktalarını ve çalışma disiplinini tek ekrandan izler. Öğretmenler saniyeler içinde yapay zeka destekli kişiselleştirilmiş ödev setleri oluşturabilir ve velilere otomatik rapor iletebilir."
              },
              {
                q: "Günlük Seri (Streak) ve Liderlik Tablosu motivasyonu nasıl artırır?",
                a: "Eğitimi oyunlaştırma ilkeleriyle harmanladık. Her gün en az bir çalışma oturumu tamamlamak serinizi (Streak) korur. Çözülen zor sorular ve kazanılan kavramlar size XP kazandırır ve sınıfınızın liderlik tablosunda adınızı yukarılara taşır. Bu mekanizma düzenli çalışma disiplinini kalıcı alışkanlığa dönüştürür."
              },
              {
                q: "Öğrenci verileri nasıl korunur ve gizlilik standartları nelerdir?",
                a: "OLTVIA, 6698 sayılı KVKK ve Avrupa Birliği GDPR yönergeleriyle tam uyumlu çalışır. Öğrenci verileri, deneme netleri ve yapay zeka yazışmaları uçtan uca askeri düzeyde (AES-256) şifrelenir. Verileriniz asla üçüncü taraflara satılmaz veya ticari reklam hedeflemesinde kullanılmaz."
              }
            ];

/** İki sütunlu SSS: solda sabit başlık, sağda sorular. */
export default function Faq() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section id="sss" className="scroll-mt-24 max-w-7xl mx-auto px-6 mb-44 grid lg:grid-cols-[1fr_1.5fr] gap-12 lg:gap-20 items-start">
      <div className="lg:sticky lg:top-32 space-y-7">
        <div className="liquid-glass-badge"><span className="liquid-glass-title text-base sm:text-lg">Sıkça Sorulan Sorular</span></div>
        <Rise parts={[{ t: 'Aklınıza Takılan Her Şey' }]} />
        <p className="lp-lead">OLTVIA&apos;nın yapay zeka dinamikleri, çalışma yöntemleri ve güvenliği hakkında merak edilenler.</p>
      </div>
      <div className="space-y-3">
        {FAQ.map((f, i) => {
          const on = open === i;
          return (
            <div key={i} className="lp-card rounded-2xl">
              <h3>
                <button type="button" aria-expanded={on} aria-controls={'sss-' + i} onClick={() => setOpen(on ? null : i)} className="w-full p-5 sm:p-7 flex items-center gap-4 sm:gap-6 text-left">
                  <span className="font-sans text-[15px] font-semibold tabular-nums text-[var(--violet-t)]">0{i + 1}</span>
                  <span className="flex-1 text-lg sm:text-xl font-semibold leading-snug">{f.q}</span>
                  <span className="lp-tile w-10 h-10 rounded-full transition-transform duration-300" style={{ transform: on ? 'rotate(135deg)' : 'none' }}><Plus size={20} className="lp-line" /></span>
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div id={'sss-' + i} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
                    <p className="lp-lead px-5 sm:px-7 pb-7 sm:pl-[4.75rem]">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
