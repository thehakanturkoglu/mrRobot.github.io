# FOSFOR · BBS 78

Amber ekranlı, 70'ler-80'ler ruhlu retro blog / bülten sistemi. React + Vite.

## Gereksinimler
- Node.js (18+) — `node -v` ile kontrol et. Yoksa: https://nodejs.org

## Yerel çalıştırma
```bash
npm install
npm run dev
```
Tarayıcıda `http://localhost:5173` aç.

## GitHub Pages'e yayınlama (kullaniciadi.github.io)

### 1) Repoyu hazırla
GitHub'da `kullaniciadi.github.io` adında repo aç (kendi kullanıcı adınla).

```bash
git init
git add .
git commit -m "FOSFOR BBS ilk yayın"
git branch -M main
git remote add origin https://github.com/KULLANICIADI/KULLANICIADI.github.io.git
git push -u origin main
```

### 2) Yayınla
```bash
npm run deploy
```
Bu komut projeyi derler ve `gh-pages` dalına gönderir.

### 3) GitHub ayarı (ilk seferde)
Repo → Settings → Pages → "Build and deployment" → Source: **Deploy from a branch** → Branch: **gh-pages** / root → Save.

1-2 dakika sonra siten `https://kullaniciadi.github.io` adresinde canlı.

## Güncelleme yaparken
Kod değişikliğinden sonra sadece:
```bash
git add . && git commit -m "güncelleme"
git push
npm run deploy
```

## Önemli notlar
- Repo adın `kullaniciadi.github.io` DEĞİLSE (örn. `fosfor-bbs`), `vite.config.js` içindeki `base` değerini `"/fosfor-bbs/"` yap.
- Veriler tarayıcının localStorage'ında tutulur: her ziyaretçi kendi cihazındaki veriyi görür. Gerçek çok kullanıcılı blog için bir backend (Supabase/Firebase gibi) gerekir.
- Buradaki "giriş" sistemi bir vitrin/demo'dur — parolalar tarayıcıda düz metin durur, gerçek güvenlik sağlamaz. Hassas hiçbir şeyi "özel" yazıya güvenerek saklama.
