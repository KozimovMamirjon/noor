# noor'ni GitHub'ga joylash rejasi

Maqsad: noor hub'ni dasturlashni bilmagan odam ham Windows'da o'rnata olsin. Hub kichik, har bir ilova ichidan alohida o'rnatiladi. Ilova qo'shilsa yoki yangilansa, GitHub ham yangilanadi.

## Foydalanuvchi qarorlari (2026-12-23)
- [x] Yuklab olish: electron-builder, GitHub CLI
- [x] GitHub'ga kirdi: https://github.com/KozimovMamirjon/noor
- [x] Repo **hozircha yopiq**. Ochishni faqat o'zi aytadi.
- [x] Mac kerak emas: faqat Windows
- [x] noor'da nima bo'lsa hammasi chiqadi, telefon uchun `ooqi.apk` ham. Yuklaganlarda ham bizdagidek ishlasin.
- [x] Hub va ilovalar ajratilsin: kerakli ilovani foydalanuvchi o'zi o'rnatadi
- [x] 2026-12-27: repo ochildi (foydalanuvchi tanladi), noor o'zini o'zi yangilaydi
- [ ] Kod uchun litsenziya (tanlanmasa, barcha huquqlar himoyalangan)

## Holat
- Hub o'rnatuvchisi ~113 MB (kamaymaydi: ichida Electron bor). ooqi paketi 51 MB, toopla 66 MB.
- Paketlar `ilovalar` relizida, noor versiyalari `v*` relizlarida. Yangilash tartibi: `docs/dasturchi.md`.
- GitHub Actions har `v*` tegida toza Windows'da: yig'adi, o'rnatadi, ilovalarni hub ichidan o'rnatadi, AI va video vositalarini sinaydi, o'chiradi.
- **Repo ochiq turishi shart**: ilovalarni o'rnatish va noor'ning yangilanishi fayllarni kirishsiz yuklaydi. Yopilsa, hech kimda ishlamay qoladi.

## Repoga hech qachon kirmaydi
- `android/key/` (imzo kaliti va paroli), `android/tools/`, `node_modules/`, `dist/`, `test-output/`, `.cache/`
- `lugat-data/raw/` (~1 GB), `lugat-data/build/`, `ooqi-old.db`, `ooqi-mobile.db`
- `ooqi.db`: 100 MB dan katta, `ilovalar` relizidagi paket ichida turadi
- `release/` (yig'ilgan o'rnatuvchi va paketlar)
- Foydalanuvchining shaxsiy kutubxonasi (`Hujjatlar\quti`), email, shaxsiy yo'llar. Har pushdan oldin qidirib tekshiriladi.

## Ochiq masalalar
- Lug'at litsenziyalari tekshirilgan (`LICENSE-DATA.md`): tarqatish mumkin, manba ko'rsatiladi, baza CC BY-SA 4.0.
- Imzosiz ilova: SmartScreen ogohlantiradi, README'da ochish yo'li bor. Imzo pullik, foydalanuvchisiz olinmaydi.
- toopla AI modeli (~330 MB) birinchi ochilishda Hugging Face'dan yuklanadi.
