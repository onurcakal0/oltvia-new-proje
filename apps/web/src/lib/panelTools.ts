/**
 * Panelin her yerinden açılabilen araçlar: OLTVAI çekmecesi, öğretmen müdahalesi,
 * odak modu ve komut paleti. Bileşenler buradaki fonksiyonları çağırır; araçları
 * `OltviaPanelTools` tek yerde dinler ve gösterir.
 */

export interface AssistantContext {
  /** Sohbet geçmişi bu kimlikle ayrılır; aynı konu yeniden açılınca kaldığı yerden sürer. */
  id: string;
  title: string;
  meta: string;
  opening: string;
  prompts: Array<{ label: string; reply: string }>;
  /** Serbest yazılan mesajlara sırayla verilen yönlendirme adımları. */
  steps: string[];
}

export type InterventionKind = 'message' | 'etut' | 'test';

export interface InterventionTarget {
  /** Boşsa şubenin tamamı seçilir. */
  studentName?: string;
  branch: string;
  topic: string;
  kind: InterventionKind;
}

export interface FocusTask {
  title: string;
  note: string;
  /** Günlük rotadaki durağın sırası. Rota dışı görevlerde boştur. */
  stepIndex?: number;
}

interface ToolEvents {
  assistant: AssistantContext;
  intervention: InterventionTarget;
  focus: FocusTask;
  palette: null;
  /** Odak modunda tamamlanan durağın sırası. */
  'focus-done': number;
}

export function openTool<K extends keyof ToolEvents>(tool: K, detail: ToolEvents[K]): void {
  window.dispatchEvent(new CustomEvent(`oltvia_tool_${tool}`, { detail }));
}

export function onTool<K extends keyof ToolEvents>(tool: K, handler: (detail: ToolEvents[K]) => void): () => void {
  const listener = (e: Event) => handler((e as CustomEvent<ToolEvents[K]>).detail);
  window.addEventListener(`oltvia_tool_${tool}`, listener);
  return () => window.removeEventListener(`oltvia_tool_${tool}`, listener);
}

export function goTab(tab: string): void {
  window.dispatchEvent(new CustomEvent('oltvia_switch_tab', { detail: { tab } }));
}

/* ── Bağlamlar ─────────────────────────────────────────────────────────── */

const STUDENT_STEPS = [
  'Güzel, buradan ilerleyelim. Soruda sana verilenleri tek tek yaz. Hangisi seni doğrudan sonuca yaklaştırıyor?',
  'Şimdi bir adım öncesine bak: bu bilgiyi hangi tanım veya kural birbirine bağlıyor? Kuralı kendi cümlenle söyle.',
  'Kuralı en küçük örnekte dene. Sonuç beklediğin gibi çıktı mı, çıkmadıysa hangi satırda ayrıldı?',
  'Son kontrol: aynı soruda bir sayıyı değiştirsem çözümünün hangi adımı değişirdi? Bunu söyleyebiliyorsan konu oturmuş demektir.',
];

export function topicContext(t: {
  topic_name: string;
  section_name: string;
  outcome_code: string | null;
  outcome_description: string | null;
  total_questions: number;
  wrong_count: number;
  blank_count: number;
  accuracy: number;
}): AssistantContext {
  const missed = [t.wrong_count && `${t.wrong_count} yanlış`, t.blank_count && `${t.blank_count} boş`].filter(Boolean).join(' ve ');
  return {
    id: `konu:${t.section_name}:${t.topic_name}:${t.outcome_code ?? ''}`,
    title: t.topic_name,
    meta: [t.section_name, t.outcome_code, `başarı %${t.accuracy}`].filter(Boolean).join(' · '),
    opening:
      `Bu denemede ${t.topic_name} konusundan ${t.total_questions} soru geldi${missed ? `, ${missed} var` : ', hepsi doğru'}.` +
      (t.outcome_description ? ` Ölçülen kazanım: ${t.outcome_description}` : '') +
      '\n\nCevaba geçmeden önce ayıralım: soruyu okurken mi, kuralı seçerken mi, yoksa işlemde mi takıldın?',
    prompts: [
      { label: 'Kuralı seçerken takıldım', reply: `${t.topic_name} sorularında önce "ne isteniyor?" sorusunu cevapla, sonra kuralı seç. Son yanlışında istenen şey neydi, sen hangi kuralla başladın?` },
      { label: 'İşlem hatası yaptım', reply: 'İşlem hatası çoğu zaman aynı satırda tekrar eder. Çözümünü satır satır yaz ve sonucu yerine koyarak geriye doğru kontrol et. İlk hangi satır tutmuyor?' },
      { label: 'Konuyu hiç bilmiyorum', reply: `O zaman tanımdan başlayalım. ${t.topic_name} denince aklına gelen ilk cümleyi yaz; eksik olsun, birlikte tamamlarız.` },
    ],
    steps: STUDENT_STEPS,
  };
}

export function focusContext(task: FocusTask): AssistantContext {
  return {
    id: `odak:${task.title}`,
    title: task.title,
    meta: 'Odak oturumu',
    opening: `Bu oturumda yalnızca ${task.title} var. Takıldığın yerde bana yaz; cevabı vermem, bir sonraki adımı bulmanı sağlarım.\n\nBaşlamadan önce: 25 dakikanın sonunda elinde ne olmasını istiyorsun?`,
    prompts: [
      { label: 'Nereden başlayayım?', reply: 'En kısa soruyla başla. Verilenleri ve isteneni ayrı ayrı yaz; ikisini bağlayan ilk kural hangisi?' },
      { label: 'İpucu ver', reply: 'Sorudaki en özel bilgiyi bul: diğer sorularda olmayan ama burada verilen. O bilgi neden verilmiş olabilir?' },
      { label: 'Dikkatim dağıldı', reply: 'Olur. Kalemi bırak, üç nefes al ve yalnızca bir sonraki satırı yaz. O satır ne?' },
    ],
    steps: STUDENT_STEPS,
  };
}

export function riskContext(r: { name: string; branch: string; note: string; delta: number; trend: number[] }): AssistantContext {
  const first = r.name.split(' ')[0];
  return {
    id: `risk:${r.branch}:${r.name}`,
    title: r.name,
    meta: `${r.branch} · son dönem değişimi −%${Math.abs(r.delta)}`,
    opening:
      `${r.note}. Son beş ölçüm: ${r.trend.join(', ')}.\n\n` +
      `Düşüş ${r.trend[0] - r.trend[1] >= r.trend[r.trend.length - 2] - r.trend[r.trend.length - 1] ? 'başlangıçta daha sert' : 'son ölçümlerde hızlanıyor'}. ` +
      `${first} ile konuşmadan önce nedeni ayırmak işinizi kolaylaştırır: konu eksiği mi, düzen mi, motivasyon mu?`,
    prompts: [
      { label: 'Etüt için plan öner', reply: 'Tek konu, 40 dakika: ilk 10 dakika öğrencinin kendi çözdüğü bir soru, sonraki 20 dakika hatanın çıktığı adım, son 10 dakika benzer iki soru. Hatayı siz söylemeyin, ona buldurun.' },
      { label: 'Görüşmeye nasıl başlarım?', reply: `Sonuçla değil, gözlemle başlayın: "Son haftalarda zorlandığını fark ettim, sana nasıl geliyor?" ${first} anlattıktan sonra tek bir küçük hedef belirleyin.` },
      { label: 'Tekrar testi nasıl olmalı?', reply: 'Kısa tutun: 4 temel, 4 orta, 4 sınav düzeyi soru. İlk grupta hata varsa tanıma dönün; yalnızca son grupta varsa süre ve soru okuma çalışın.' },
    ],
    steps: [
      'Bu bilgiyi son ödev ve deneme sonuçlarıyla yan yana koyun. Düşüş tek konuda mı, birden çok derste mi görülüyor?',
      'Tek konudaysa etüt, birden çok dersteyse kısa bir görüşme daha doğru ilk adım olur.',
      'Bir hafta sonrası için ölçülebilir tek bir hedef seçin ve öğrenciyle birlikte yazın.',
    ],
  };
}

export const CLASS_DERIVATIVE_CONTEXT: AssistantContext = {
  id: 'sinif:12-A:turev',
  title: 'Türev kazanımı',
  meta: '12-A · başarı %38',
  opening:
    '12-A sınıfında türev kazanımında başarı %38 ve üç denemedir düşüyor.\n\nTekrara başlamadan önce hatanın nerede toplandığına bakalım: türev alma kuralları mı, yoksa grafiği yorumlama mı?',
  prompts: [
    { label: 'Derste nasıl ele alayım?', reply: 'Derse bir grafikle başlayın ve kural yazmadan sorun: "Fonksiyon nerede artıyor, bunu eğimden nasıl anlarsın?" Kural, öğrencinin cevabından sonra gelsin.' },
    { label: 'Tekrar testini kurgula', reply: '12 soru yeterli: 4 kural uygulama, 4 grafik yorumlama, 4 sınav düzeyi. Hangi grupta takıldıkları bir sonraki dersin konusunu belirler.' },
  ],
  steps: [
    'Son denemedeki türev sorularını iki gruba ayırın: kural soruları ve yorum soruları. Hangi grupta boş daha çok?',
    'Boşlar çoksa konu eksiği, yanlışlar çoksa kural karışıklığı öndedir. Tekrar testini buna göre ağırlıklandırın.',
  ],
};
