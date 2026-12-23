# Dasturchi uchun

Ichki nomlar: noor = `nur`, toopla = `quti`.

## Ishga tushirish
- Node 22.13+ kerak. `npm ci`, keyin `npm start` (Windows'da `nur.cmd` ham bo'ladi).
- `lugat-data/ooqi.db` repoda yo'q: `ilovalar` relizidagi `ooqi-….zip` ichidan olib, `lugat-data/` ga qo'ying.
- O'zgarishlar darhol ko'rinadigan rejim: `npm run dev`

## Sinov
- `npm run test:e2e` → "ALL OK" (natijalar `test-output/` da)
- `node scripts/run-ooqi-shots.cjs` → "errors: 0"
- `node scripts/lugat/forms-check.mjs` → "shakllar: OK"
- `node scripts/apps-check.cjs` → "ilovalar: OK" (o'rnatish, yangilash, o'chirish)
- `npm run test:packed -- <noor.exe yo'li>` → "PACKED OK" (yig'ilgan ilova; `NOOR_SMOKE_AI=1` AI'ni ham sinaydi)

## O'rnatuvchi yig'ish
- `npm run dist:win`. Natija: `release/`
- Reliz: `package.json` dagi versiyani oshiring va `v<versiya>` tegini push qiling. GitHub Actions yig'adi, sinaydi va Releases'ga qo'yadi.

## Hub va ilova paketlari
noor o'rnatuvchisida faqat hub va ilovalarning yengil kodi bor. Og'ir qismi (ooqi bazasi, toopla AI kutubxonalari) alohida zip: `electron/apps.cjs` uni yuklaydi, `electron/packs.json` dagi summa bilan solishtiradi va `<userData>/apps/<id>` ga ochadi.

- Paket yig'ish: `npm run packs -- ooqi` (faqat o'zgargan ilova). `packs.json` yangilanadi, uni commit qiling.
- Yuklash: `gh release upload ilovalar release/packs/<fayl>.zip`. Eski zip'larni o'chirmang: eski noor o'shalarni so'raydi.
- Tartib muhim: avval paket yuklanadi, keyin noor relizi chiqadi.
- Telefon: APK imzo kaliti faqat shu kompyuterda, shuning uchun relizdan keyin qo'lda qo'shiladi: `gh release upload v<versiya> android/ooqi.apk LICENSE-DATA.md`.
- Yangi ilova paketi: `scripts/build-packs.cjs` dagi `FILL`.

## Tuzilma
```
electron/   asosiy jarayon: oynalar, kutubxona (library.cjs), kengaytma ko'prigi (bridge.cjs)
src/        interfeys: styles/tokens.css, brand.jsx, hub/, quti/, ooqi/
extension/  Chrome/Edge kengaytmasi
mobile/, android/  ooqi'ning Android qobig'i
scripts/    sinovlar, ikonkalar, lug'at yig'ish (lugat/), APK (mobile/)
```
Yangi ilova: `electron/main.cjs` dagi `APPS`, `openApp` va `devDirs`, `scripts/build-packs.cjs` dagi `FILL`, `src/<ilova>/`, `src/main.jsx` dagi yo'nalish, README. Hub kartasi o'zi chiqadi.
