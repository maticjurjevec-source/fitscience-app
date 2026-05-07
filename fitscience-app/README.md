# 🏋️ FitScience - Znanstveno utemeljeni fitnes treningi

Mobilna aplikacija s programi vrhunskih trenerjev sveta: Andy Galpin, Andrew Huberman, Jeff Nippard, Mike Israetel, Brad Schoenfeld.

## 📱 Hitri deployment na Vercel (5 minut)

### 1. Pridobi račun
- Pojdi na **https://vercel.com**
- Klikni **"Sign Up"** in se prijavi z GitHub računom (najlažje) ali e-pošto

### 2. Naloži kodo

**Možnost A - Drag & Drop (najlažje):**
1. Na Vercel klikni **"Add New..."** → **"Project"**
2. Klikni **"Browse"** ali povleči celotno mapo `fitscience-app` (ne samo posameznih datotek!)
3. Vercel avtomatsko zazna Vite projekt
4. Klikni **"Deploy"**
5. Počakaj ~1 minuto

**Možnost B - Preko GitHub:**
1. Ustvari nov GitHub repozitorij (npr. "fitscience")
2. Naloži vse datoteke v repozitorij
3. Na Vercel: **"Import Git Repository"** → izberi repozitorij
4. Klikni **"Deploy"**

### 3. Dobiš povezavo
Po končanem deployment-u boš dobil URL kot:
- `fitscience-abc123.vercel.app`
- Lahko ga preimenuješ v Settings → Domains

### 4. Naloži na telefon

**📱 iPhone (Safari):**
1. Odpri povezavo v Safariju
2. Klikni gumb **Share** (kvadrat s puščico navzgor)
3. Drsaj navzdol → **"Add to Home Screen"**
4. Klikni **"Add"**
5. Ikona se pojavi na domačem zaslonu kot prava aplikacija!

**🤖 Android (Chrome):**
1. Odpri povezavo v Chrome
2. Klikni meni (3 pikice zgoraj desno)
3. **"Add to Home screen"** ali **"Install app"**
4. Potrdi
5. Aplikacija se namesti

## 🛠️ Lokalni razvoj (neobvezno)

Če želiš pred deployment-om testirati lokalno:

```bash
npm install
npm run dev
```

Odpri `http://localhost:5173`

## 📂 Struktura projekta

```
fitscience-app/
├── public/
│   ├── manifest.json    # PWA manifest
│   └── icon.svg         # Ikona aplikacije
├── src/
│   ├── FitScience.jsx   # Glavna komponenta
│   ├── main.jsx         # Vstopna točka
│   └── index.css        # Globalni stili
├── index.html           # HTML template
├── package.json         # Odvisnosti
├── tailwind.config.js   # Tailwind konfiguracija
├── vite.config.js       # Vite konfiguracija
└── postcss.config.js    # PostCSS konfiguracija
```

## ✨ Funkcionalnosti

- 13 znanstveno utemeljenih programov
- 20+ vaj z animiranimi SVG demonstracijami
- Sledenje napredku
- PWA - deluje kot prava aplikacija na telefonu
- Optimizirano za mobilne naprave

## 🎓 Avtorji programov

- **Andy Galpin** (PhD) - 3×5 Strength Protocol, Hybrid Athlete
- **Andrew Huberman** - Foundational Fitness Protocol
- **Jeff Nippard** - Push/Pull/Legs
- **Mike Israetel** - Volumen periodizacija
- **Brad Schoenfeld** - Upper/Lower Split
- **Jim Wendler** - 5/3/1 Program
- **Layne Norton** (PhD) - PHAT Program
- **Charles Poliquin** - German Volume Training
