# BİLSEM Akademi

1-4. sınıf öğrencileri için zihinsel beceri geliştirme platformu. 1, 2 ve 3. sınıf "BİLSEM hazırlık", 4. sınıf "ileri zihinsel beceri geliştirme" programıdır. "BİLSEM Akademi" geçici bir addır; yönetici panelinden (Marka ve ayarlar) ya da `src/config/brand.ts` dosyasından değişir.

Platform resmî bir kurumla bağlantılı değildir, gerçek sınav sorusu içermez, zekâ puanı ya da başarı garantisi vermez.

## Hızlı başlangıç (demo modu)

Gerekenler: Node.js 22.9 veya üstü.

```bash
npm install
npm run dev          # http://localhost:5173
```

Demo modunda sunucu yoktur, veriler tarayıcının yerel deposunda durur.

| Rol | Giriş | Şifre |
|---|---|---|
| Öğrenci, 2. sınıf | deniz | 1234 |
| Öğrenci, 1. sınıf | ada | 1234 |
| Öğrenci, 4. sınıf | kerem | 1234 |
| Veli | veli@demo.test | demo-veli |
| Öğretmen | ogretmen@demo.test | demo-ogretmen |
| Yönetici | yonetici@demo.test | demo-yonetici |

Bu hesaplar yalnızca demo derlemesinde vardır, sunucuda oluşturulmaz.

## Sunucuyla çalıştırma

```bash
cp .env.example .env     # VITE_API_URL=/  ADMIN_EMAIL  ADMIN_PASSWORD  DATABASE_URL
npm run build            # arayüz: dist/
npm run build:server     # sunucu: dist-server/main.js
NODE_ENV=production npm start
```

Sunucu açılışta `db/schema.sql` dosyasını uygular (yinelenebilir), sabit içerik tablolarını doldurur, `dist/` klasörünü ve `/api` uçlarını aynı adresten sunar. Geliştirirken `DATABASE_URL` boşsa PGlite (gömülü PostgreSQL) kullanılır: `npm run dev:server`.

Üretimde HTTPS veren bir ters vekil kullanın ve `TRUST_PROXY=1` yapın. Oturum çerezi üretimde `Secure` işaretlidir, HTTPS olmadan giriş yapılamaz. Bütün değişkenler `.env.example` içinde açıklıdır.

Veritabanı kullanıcısının tabloların sahibi olması ve `app_user` rolünü oluşturabilmesi (`CREATEROLE`) gerekir. Yetkiniz yoksa rolü yönetici bir kez açsın:

```sql
create role app_user nologin; grant app_user to uygulama_kullanicisi;
```

## Mimari

```
src/engine/     Soru motoru: şablonlar, çeldiriciler, doğrulama, sınav kurucu (React'ten bağımsız)
src/domain/     Adaptif seviye, ödüller, raporlar, soru editörü kuralları
src/data/       Tablo tipleri ve yerel depo (repository katmanı)
src/services/   Backend arayüzü (demo ve http), yetki, ilerleme
src/games/      Oyun kuralları (logic, rhythm) ve ekranları (ui)
src/pages/      public, student, parent, teacher, admin, shared
server/         Fastify API: oturum, eşitleme, sunucu tarafı doğrulama
denetim/        Bağımsız soru denetçisi (npm run denetle)
db/schema.sql   Tablolar, kısıtlar, indeksler, satır düzeyi güvenlik
tests/          unit, server (gerçek SQL), e2e (Playwright)
```

- **Soru kimliği** `şablon~sınıf~seviye~anahtar` biçimindedir. Aynı kimlik her yerde aynı soruyu üretir; sunucu cevabı bu sayede kendisi yeniden hesaplar.
- **İçerik sürümü**: anahtarın başındaki `3.` soru havuzunun sürümüdür (`CONTENT`, `src/engine/index.ts`). Geniş havuz `r.yeni` (2 ve üstü), düzeltilmiş içerik `r.duzgun` (3 ve üstü) iken kullanılır, böylece eski kayıtlardaki sorular değişmez (`tests/unit/surum.test.ts`). Yayındaki bir havuzu ya da şablonu değiştirirken sürümü artırın.
- **Sürekli soru denetimi** (`denetim/`): `npm run denetle` rastgele yeni sorular üretir ve yazım, çizim, seçenek ve cevap kurallarını sınar. 85 türde cevabı, üretici koda bakmadan, yalnızca ekrandaki veriden yeniden çözer. Her gönderimde ve her gece yeni bir anahtarla çalışır (`.github/workflows/denetim.yml`); hata bulursa soru kimliğini yazar ve iş başarısız olur. Kelime ve anlam sorularında anlam hatasını yakalayamaz, bu listeleri değiştirirken okuyarak kontrol edin.
- **Tekrar önleme**: `nextRound` ve `freshen`, her sorunun özünü (`coreKey`: seçenek sırası ve çeldiriciler sayılmaz) öğrencinin son 600 sorusuyla karşılaştırır. Yeni soru kalmadıysa en uzun süre önce görülen gelir.
- **Önce yerel**: her işlem tarayıcıya yazılır, sunucu modunda kuyrukla gönderilir. Bağlantı kesilse de çalışma sürer.
- **Adaptif seviye** (`src/domain/adaptive.ts`): beceri başına 1-10. %85 ve üstü yükseltir, %60-84 korur, altı düşürür ve konu önerir. Süre hiçbir zaman ceza değildir.

### Yeni soru eklemek

1. Kod yazmadan: Yönetici, Sorular, Görsel soru hazırla. Yayın için otomatik denetim ve önizlemede doğru çözüm şarttır.
2. Yeni şablon: `src/engine/templates/` altına ekleyin. `tests/unit/engine.test.ts` şablonu bütün sınıf ve seviyelerde kendiliğinden sınar. `tests/unit/cesitlilik.test.ts` her seviyede en az 16 farklı soru ister.
3. Yeni bilmece, deyim, kelime ya da öykü: `src/engine/icerik.ts` listelerine satır ekleyin.

### Ücret ve sınırlar

Platform ücretsizdir ve ticari amacı yoktur. Üyelik planı, ödeme, günlük soru sınırı ya da kilitli içerik bulunmaz. Serbest çalışma sınırsızdır: her 10 soruluk tur bitince yenisi kendiliğinden gelir (`nextRound`). Yalnızca ödevler ve denemeler belirli sayıda soru içerir. Yönetici bir kategori, oyun ya da şablonu geçici olarak kapatabilir.

## Güvenlik

- Parolalar scrypt ile özetlenir; oturum anahtarının yalnızca özeti saklanır. Çerez HttpOnly, SameSite=Strict.
- Bütün tablolarda satır düzeyi güvenlik açıktır. İstekler düşük yetkili `app_user` rolüyle çalışır: öğretmen yalnızca kendi sınıfını, veli yalnızca kendi çocuğunu görür.
- Doğruluk, XP, beceri düzeyi ve rozet koşulu sunucuda hesaplanır.
- Beşinci hatalı girişten sonra hesap 1, 2, 4... dakika (en çok 60) kilitlenir. Giriş uçları IP başına dakikada 60, API oturum başına 300 istekle sınırlıdır.
- Çocuktan e-posta, soyadı, doğum tarihi, fotoğraf istenmez. Hesap veli onayı ya da öğretmen beyanı olmadan açılmaz. Veli onayı geri çektiğinde öğrencinin bütün verisi silinir.

## Testler

```bash
npm test              # birim ve sunucu testleri
npm run test:e2e      # tarayıcı testleri (ilk kez: npx playwright install chromium)
TEST_DATABASE_URL=postgres://... npx vitest run tests/server   # boş bir PostgreSQL veritabanında
```

## Yayına almadan önce

- **KVKK metinleri taslaktır.** Aydınlatma ve açık rıza metinlerini hukukçuya inceletin; veri sorumlusu ve iletişim bilgilerini doldurun.
- **Resmî BİLSEM bilgisi** güncel kılavuzla karşılaştırılmadı. Yönetici, Marka ve ayarlar bölümünde kontrol edip kaydedin.
- Veli onayı, işaretleme ve kayıtla alınır; velinin kimliği ayrıca doğrulanmaz.
- E-posta gönderimi yoktur: e-posta doğrulama ve "şifremi unuttum" bağlantısı eklenmelidir. Şimdilik yetişkin parolasını yönetici yeniler.
- Soruları bir sınıf öğretmeni ya da alan uzmanı gözden geçirmelidir. Otomatik denetim yapıyı doğrular, pedagojik uygunluğu değil.

## Bilinen sınırlar

- Sorular cihazda üretildiği için teknik bilgisi olan biri doğru cevabı çıkarabilir. Sunucu cevabı doğrular ama gözetimli sınav güvenliği sağlamaz.
- Oyun yıldızları istemciden gelir; sunucu yalnızca sınırlarını denetler.
- Çalgı sesleri sentezlenir, gerçek kayıt değildir. Sesli okuma cihazdaki Türkçe sese bağlıdır.
- "PDF kaydet" tarayıcının yazdırma penceresini açar.
- Öğretmen ve veli ekranları canlı güncellenmez, sayfa yenilenince güncel veriyi alır.
- `npm audit`, yalnızca derlemede kullanılan `vite-plugin-pwa` bağımlılıklarında 4 orta düzey uyarı verir; çalışan sunucuya girmez.
