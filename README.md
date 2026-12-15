# 🎯 Odak – Görev Yöneticisi

React Native (Expo Go) + Supabase ile geliştirilmiş, görevleri **öncelik** ve **tarihe** göre düzenleyen mobil uygulama.

## Özellikler
- E-posta/şifre ile kayıt ve giriş (oturum cihazda saklanır)
- Görev ekleme, düzenleme, silme
- Öncelik: Düşük (yeşil) / Orta (turuncu) / Yüksek (kırmızı)
- Son tarih seçimi (hızlı seçenekler + gün gün ayarlama)
- **Bugün / Yaklaşan / Tamamlanan** sekmeleri
- Öncelik filtresi ve arama
- Tamamlanan görev: **pembe** kart + ✅ 👏 👍 ❤️ köşe emojileri
- Yapılmayan (tarihi geçmiş) görev: **gri** kart + 😢 😞 😔 köşe emojileri
- Aşağı çekerek yenileme, yüklenme ve hata durumları, akıcı animasyonlar
- RLS ile her kullanıcı sadece kendi verisini görür

## Dosya yapısı
```
odak/
├── App.js
├── sql/schema.sql
└── README.md
```

## 1) Gerekli programlar
1. **Node.js (LTS)**: https://nodejs.org
2. **Git**: https://git-scm.com
3. Telefonuna **Expo Go** (App Store / Google Play)
4. Bir kod editörü (VS Code önerilir)

Kontrol: `node -v`, `npm -v`, `git --version`

## 2) Expo projesi oluşturma
```bash
npx create-expo-app@latest odak --template blank
cd odak
```

## 3) Paketleri yükleme
```bash
npm install @supabase/supabase-js react-native-url-polyfill
npx expo install @react-native-async-storage/async-storage react-native-safe-area-context
```

## 4) Supabase projesi
1. https://supabase.com adresinde ücretsiz hesap aç.
2. **New project** → isim: `odak`, bir veritabanı şifresi belirle, bölge seç, oluştur.
3. **Authentication → Providers → Email**: Hızlı test için **"Confirm email"** seçeneğini kapatabilirsin (açık kalırsa kayıt sonrası e-postadaki bağlantıyla doğrulama gerekir).

## 5) SQL'i çalıştırma
1. Supabase panelinde **SQL Editor → New query**.
2. `sql/schema.sql` içeriğini yapıştır ve **RUN**'a bas.
3. **Table Editor**'de `tasks` tablosunu görmelisin.

## 6) Bağlantı bilgileri
Supabase → **Project Settings → API**:
- **Project URL** → `SUPABASE_URL`
- **anon public** key → `SUPABASE_ANON_KEY`

`App.js` dosyasının en üstündeki iki satırı doldur.
> ⚠️ `service_role` anahtarını uygulamaya ASLA koyma ve GitHub'a yükleme.

## 7) App.js'i projeye ekleme
Expo'nun oluşturduğu `App.js` dosyasının içeriğini bu projedeki `App.js` ile değiştir. `sql/` klasörünü ve `README.md`'yi de proje köküne kopyala.

## 8) Telefonda çalıştırma
```bash
npx expo start
```
Terminaldeki QR kodu Expo Go ile okut (iPhone'da Kamera uygulamasıyla). Telefon ve bilgisayar aynı Wi-Fi'de olmalı. Bağlanmazsa: `npx expo start --tunnel`

## 9) GitHub'a yükleme
1. https://github.com/new → Repository name: `odak`, **Create repository** (README/gitignore ekleme).
2. Proje klasöründe:
```bash
git init
git add .
git commit -m "Odak: ilk sürüm"
git branch -M main
git remote add origin https://github.com/KULLANICI_ADIN/odak.git
git push -u origin main
```
3. Şifre sorulursa GitHub **Personal Access Token** kullan (Settings → Developer settings → Tokens).
4. Paylaşılacak bağlantı: `https://github.com/KULLANICI_ADIN/odak`

Sonraki güncellemeler:
```bash
git add .
git commit -m "Güncelleme"
git push
```

## Sık sorunlar
- **"Ayar gerekli" ekranı:** URL ve anon key'i `App.js`'e yazmadın.
- **Kayıt sonrası giriş olmuyor:** E-posta doğrulaması açıktır; maili doğrula veya ayarı kapat.
- **Görevler yüklenmiyor:** `schema.sql`'in hatasız çalıştığını kontrol et.

## Veritabanı Yapısı
Supabase üzerinde `tasks` tablosu kullanılır (`sql/schema.sql`).

| Sütun | Tür | Açıklama |
|---|---|---|
| id | uuid | Benzersiz görev kimliği |
| user_id | uuid | Görevin sahibi (auth.users) |
| title | text | Görev adı |
| priority | text | low / medium / high |
| due_date | date | Son tarih |
| completed | boolean | Tamamlandı mı |
| completed_at | timestamptz | Tamamlanma zamanı |
| created_at | timestamptz | Oluşturulma zamanı |

RLS (Row Level Security) politikaları sayesinde her kullanıcı yalnızca kendi görevlerini görür, ekler, günceller ve siler.

## Hazırlayan
**Beyza Gül Davarcı** – Öğrenci No: 26905006
