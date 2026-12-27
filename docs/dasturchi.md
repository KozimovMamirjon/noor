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
- `node scripts/yangilash/sinov.cjs` → "YANGILASH MODULI OK" (noor o'zini yangilashi, soxta fayllar bilan)
- `node scripts/yangilash/ornatish-sinov.cjs <papka>` → "TO'LIQ YANGILANISH OK" (haqiqiy o'rnatuvchi, boshqa nomli ikki yig'ma; tashqi terminalda ishga tushiring)
- `npm run test:packed -- <noor.exe yo'li>` → "PACKED OK" (yig'ilgan ilova; `NOOR_SMOKE_AI=1` AI'ni ham sinaydi)

## O'rnatuvchi yig'ish
- `npm run dist:win`. Natija: `release/`
- GitHub Actions `v*` tegida toza Windows'da yig'ib sinaydi, lekin reliz chiqarmaydi.

## Yangi versiya chiqarish
O'rnatgan odamlarda noor yangi versiyani o'zi topadi va o'rnatadi (`electron/yangilash.cjs`). Buning uchun reliz bir xil tartibda chiqadi:
1. `package.json` dagi versiyani oshiring: noor yangiligini faqat shu raqamdan biladi. Ilova paketi o'zgargan bo'lsa `npm run packs -- <ilova>`.
2. Toza papkada yig'ing (`npm run dist:win`), sinovlarni o'tkazing.
3. `node scripts/chiqar.cjs <papka>` tekshiradi, `--chiqar` bilan chiqaradi: avval paketlar, keyin reliz (`noor-Windows.exe`, `.blockmap`, `noor.json`). Fayl nomlarini o'zgartirmang: eski noor'lar shularni so'raydi.

- noor har 6 soatda `releases/latest/download/noor.json` ni o'qiydi, `.blockmap` bo'yicha faqat o'zgargan bo'laklarni yuklaydi (odatda 1 MB atrofida), summasini tekshiradi.
- Jim o'rnatish: kompyuter yonganda, yoki 5 daqiqa hech kim tegmasa, noor oynasi yopiq va orolchada ish, musiqa, savol bo'lmasa. O'xshamasa eski noor qayta ochiladi va o'sha versiyaga o'zi qayta urinmaydi.
- Buzuq versiya chiqib ketsa: tuzatib, raqamini yana oshirib chiqaring. Pastroq raqamga qaytmaydi.

## Hub va ilova paketlari
noor o'rnatuvchisida faqat hub va ilovalarning yengil kodi bor. Og'ir qismi (ooqi bazasi, toopla AI kutubxonalari) alohida zip: `electron/apps.cjs` uni yuklaydi, `electron/packs.json` dagi summa bilan solishtiradi va `<userData>/apps/<id>` ga ochadi.

- Paket yig'ish: `npm run packs -- ooqi` (faqat o'zgargan ilova). `packs.json` yangilanadi, uni commit qiling.
- Yuklash: `scripts/chiqar.cjs` o'zi qiladi. Eski zip'larni o'chirmang: eski noor o'shalarni so'raydi.
- Telefon: APK imzo kaliti faqat shu kompyuterda, shuning uchun relizdan keyin qo'lda qo'shiladi: `gh release upload v<versiya> android/ooqi.apk LICENSE-DATA.md`.
- Yangi ilova paketi: `scripts/build-packs.cjs` dagi `FILL`.

## Tuzilma
```
electron/   asosiy jarayon: oynalar, kutubxona (library.cjs), kengaytma ko'prigi (bridge.cjs)
src/        interfeys: styles/tokens.css, brand.jsx, hub/, quti/, ooqi/, orool/
extension/  Chrome/Edge kengaytmasi
mobile/, android/  ooqi'ning Android qobig'i
scripts/    sinovlar, ikonkalar, lug'at yig'ish (lugat/), APK (mobile/)
```
Yangi ilova: `electron/main.cjs` dagi `APPS`, `openApp` va `devDirs`, `scripts/build-packs.cjs` dagi `FILL`, `src/<ilova>/`, `src/main.jsx` dagi yo'nalish, README. Hub kartasi o'zi chiqadi.

## orool (ekran tepasidagi orolcha)

- `electron/orool/orool.cjs`: oyna, sichqoncha, nusxalar, fayllar, tarjima. `yordamchi.cs`: Windows bilan gaplashadigan kichik dastur (media, ovoz sathi, klaviatura tili, to'liq ekran, matn tanish). U Windows'ning o'z kompilyatori bilan yig'iladi: `npm run orool:helper`. `telefon.cjs`: telefondan fayl olish, faqat QR ochiq paytda ishlaydi. `namoz.cjs`: vaqtlar hisobi.
- `src/orool/`: ko'rinish. `main.js` da `S` holat, `V` har holatning ko'rinishi. Qoida: sof qora, oq yozuv, kulrang tugma, rang faqat mazmunda.
- Ochiq musiqa bo'limi uch xil: manzara (`manzara.js`, chizmasi `sahnalar.js`), osilgan plastinka (`plastinka.js`) yoki iPhone'dagidek pleyer (`pleyer.js`). Uchalasining interfeysi bir xil (`main.js` dagi `KOR`): `chiz`, `yangila`, `vaqt`, `surish`. Vaqt yangilanganda qayta chizilmaydi, faqat o'zgargan joyi almashadi; bo'lim yopilsa chizish butunlay to'xtaydi.
- Yangi manzara qo'shish: `sahnalar.js` dagi `G` ga bitta yozuv (`id, n, j, b, c, v, f`), kichik belgisi `BEL` ga, so'zlari `tur.js` dagi `LUGAT` ga.
- `src/orool/tur.js`: qaysi qo'shiqqa qaysi manzara. Tartib: hamma qo'shiqqa qo'yilgani (`data.hamma`), ijrochi uchun qo'lda tanlangani (`data.manz`), nomi va ijrochisidagi so'zlar, ovozi (`data.tovush`), bo'lmasa karvon. Ovozi: yordamchining `tur` buyrug'i chiqayotgan ovozni 10 soniya tahlil qilib beshta raqam qaytaradi, ovoz hech qayerga yozilmaydi. Qo'shiq nomi diskka yozilmaydi (o'rniga raqami) va internetga yuborilmaydi.
- `electron/orool/claude.cjs`: Claude Code so'rovlari (hook orqali, 127.0.0.1). Javob "A yoki B?" deb tugasa, `tanlov()` shu savoldan tugma chiqaradi; aniq bo'lmasa hech narsa chiqmaydi.
- Xabarning aniq joyi: Windows xabarning ochilish manzilini `wpndatabase.db` da saqlaydi, yordamchi faqat shu manzilni o'qiydi (`goto`). Claude chati `claude://code/continue?session=local_…` havolasi bilan ochiladi; `claude --desktop --resume` alohida kirishni so'ragani uchun ishlatilmaydi.
- Windows'ning kichik oynachasi (ovoz, yorug'lik, samolyot rejimi, mikrofon, kamera, klaviatura yoritqichi): hammasi explorer'dagi bitta `XamlExplorerHostIslandWindow`. Yordamchidagi `Osd()` nima o'zgarganini aniqlaydi: orolcha ko'rsatadigani bo'lsa oynacha shaffof qoladi, son o'zgarmagan bo'lsa ichidagi surgichning nomini o'qiydi (`brightnessSlider`, `KeyboardBrightnessSlider`, `volumeSlider`); shunda ham tanimasa (kamera) Windows'niki ko'rinadi. orool yashiringanda yoki to'xtaganda oynacha asliga qaytadi.
- Ma'lumot `<userData>/orool.json` da. Nusxalar diskka yozilmaydi.
- Sinov: `npx vite build && node scripts/orool/sinov.cjs` (suratlar `test-output/orool/`), `node scripts/orool/qr-sinov.mjs`.
- Paket: `node scripts/build-packs.cjs orool` (yordamchi o'zgarsa, `packs.json` ham yangilanadi).
