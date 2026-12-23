/** Holst paletinden türetilen skalalar. Tailwind renk adları bunlara bağlanır; bileşenlerdeki sınıflar aynı kalır. */
const notr = { 50: '#FBF9F0', 100: '#F4F1DE', 200: '#E6E0CB', 300: '#CFC9B7', 400: '#A5ABAB', 500: '#56636F', 600: '#465668', 700: '#33435A', 800: '#1B263B', 900: '#142336', 950: '#0D1B2A' };
const celik = { 50: '#EFF2F4', 100: '#E0E6EB', 200: '#C5D0DA', 300: '#A9BBCB', 400: '#86A0B9', 500: '#5B7693', 600: '#415A77', 700: '#344A63', 800: '#283A50', 900: '#1B263B', 950: '#0D1B2A' };
const adacayi = { 50: '#F0F3EE', 100: '#E0E7DF', 200: '#C5D1C5', 300: '#A9BBAA', 400: '#93AB97', 500: '#5F7763', 600: '#4C6150', 700: '#40543F', 800: '#35463A', 900: '#28352C', 950: '#1A241E' };
const okra = { 50: '#F8F1E3', 100: '#F1E4CB', 200: '#E6D2A9', 300: '#DCC08F', 400: '#D3AC6C', 500: '#966A2A', 600: '#7D5519', 700: '#6E4D1C', 800: '#523A18', 900: '#3C2A12', 950: '#271B0B' };
const kiremit = { 50: '#F9EDE8', 100: '#F2DAD1', 200: '#E6BBAD', 300: '#E3A392', 400: '#CF806A', 500: '#B0563F', 600: '#92412D', 700: '#783627', 800: '#5E2D22', 900: '#42211A', 950: '#2A1510' };

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    './src/pages/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/app/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        script: ['Allison', '"Birthstone Bounce"', 'WindSong', '"Alex Brush"', 'cursive'],
        serif: ['"Cormorant Garamond"', 'Cinzel', '"Playfair Display"', 'serif'],
      },
      colors: {
        slate: notr, gray: notr, zinc: notr, neutral: notr, stone: notr, purple: celik, violet: celik, indigo: celik, blue: celik, sky: celik, cyan: celik, fuchsia: celik, emerald: adacayi, green: adacayi, teal: adacayi, lime: adacayi, amber: okra, yellow: okra, orange: okra, red: kiremit, rose: kiremit, pink: kiremit,
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
}
