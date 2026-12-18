/** @type {import('next').NextConfig} */

/**
 * OLTVIA — Next.js yapılandırması.
 *
 * optimizePackageImports:
 * `lucide-react` ve `framer-motion` birer "barrel" paket: tek bir ikon için
 * `import { Home } from 'lucide-react'` yazıldığında paketin tamamı modül
 * grafiğine giriyor. Geliştirme modunda Next.js rotaları istendiği anda
 * derlediği için bu, bir sayfaya ilk tıklamada saniyelerce süren bekleme
 * olarak hissediliyordu (ölçüm: /yonetim soğuk derleme 1607 modül / 1124 ms).
 *
 * Bu ayar import'ları yalnızca gerçekten kullanılan dosyalara indirger.
 * Çıktı ve görünüm değişmez; yalnızca derlenen modül sayısı düşer.
 */
const nextConfig = {
  reactStrictMode: true,

  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

module.exports = nextConfig;
