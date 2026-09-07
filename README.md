# Blog Backend

Yahya Baltacı kişisel blog projesinin Express API servisi.

## Özellikler

- Kimlik doğrulama (JWT + HTTP-only cookie)
- Blog CRUD (taslak / yayında)
- Kategori yönetimi
- Yayınlanmış içerik için public endpoint’ler
- Prisma + PostgreSQL

## Teknolojiler

- Node.js 22.x
- Express 5
- Prisma 7
- PostgreSQL
- Argon2
- JWT
- TypeScript

## Gereksinimler

- Node.js 22.x
- npm
- PostgreSQL

## Kurulum

```bash
npm install
```

`.env` dosyası oluştur:

```env
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DB_NAME
JWT_SECRET=uzun-ve-guclu-bir-secret
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
GEMINI_API_KEY=google-ai-studio-api-anahtari
GEMINI_MODEL=gemini-3.6-flash
PEXELS_API_KEY=pexels-api-anahtari
```

| Değişken | Açıklama |
|---|---|
| `PORT` | API portu (varsayılan `5000`) |
| `DATABASE_URL` | PostgreSQL bağlantı dizisi |
| `JWT_SECRET` | JWT imzalama anahtarı |
| `FRONTEND_URL` | CORS için frontend origin |
| `NODE_ENV` | `development` / `production` |
| `GEMINI_API_KEY` | Blog taslağı üretimi için Gemini anahtarı; yoksa `GOOGLE_API_KEY` kullanılır |
| `GEMINI_MODEL` | İsteğe bağlı model adı; varsayılan `gemini-3.6-flash` |
| `PEXELS_API_KEY` | Kapak ve içerik görselleri; yoksa metin taslağı uyarıyla döner |

Coolify'da bu değişkenler backend servisinin çalışma ortamında tanımlanmalıdır. Değişken değişikliğinden sonra backend'i yeniden başlatın veya redeploy edin. Frontend'e API anahtarı eklemeyin.

## AI blog taslakları

`POST /api/blogs/generate` admin oturumu ve 1–6000 karakterlik `prompt` alır. Konuya göre başlık, kısa açıklama, HTML, SEO alanları ve mevcut kategorileri üretir; slug formda oluşturulur. Kısa kişisel notlar uzun teknik makalelere zorlanmaz ve verilmemiş kişisel deneyimlerin eklenmemesi istenir.

Gemini'nin yapılandırılmış JSON çıktısı aynı Zod şemasıyla doğrulanır. Biçim hatasında bir kez yeniden üretim yapılır; kota veya erişim hataları otomatik tekrarlanmaz. Her üretim bağımsızdır ve `store: false` kullanır. API anahtarı ve model adı istek sırasında ortamdan okunur.

Görseller için model URL yerine arama sorguları üretir. Pexels sonuçları açıklama/sorgu eşleşmesine göre seçilir; eşleşmeyen ve tekrar eden fotoğraflar atlanır. Kapak ve en fazla iki içerik görseli, temsili görsel açıklaması ve kaynak bağlantılarıyla eklenir. Bu seçim fotoğraf açıklamasına dayanır, görselin kendisini analiz etmez. Pexels hatasında metin korunur ve `draft.warnings` formda gösterilir.

Regresyon kontrolleri: `npm test`. Harici API çağırmadan şema doğrulamasını, çıktı düzeltmesini, güvenli HTML'yi, görsel seçimini ve Pexels hata durumlarını sınar. Gerçek içerik kalitesi ayrıca staj notu, günlük konu ve teknik istek gibi farklı promptlarla gözden geçirilmelidir.

## Veritabanı

```bash
npx prisma migrate dev
npx prisma generate
npm run seed
```

Production’da:

```bash
npm run migrate:deploy
```

## Geliştirme

```bash
npm run dev
```

API varsayılan olarak `http://localhost:5000` adresinde çalışır.

## Scriptler

| Komut | Açıklama |
|---|---|
| `npm run dev` | Geliştirme sunucusu (`tsx watch`) |
| `npm run build` | Prisma generate + TypeScript build |
| `npm start` | Migration deploy + production sunucu |
| `npm run typecheck` | TypeScript kontrolü |
| `npm test` | AI taslağı ve görsel regresyon testleri |
| `npm run seed` | Seed verisi |

## API özeti

| Prefix | Açıklama |
|---|---|
| `GET /api/health` | Sağlık kontrolü |
| `/api/auth` | Giriş / çıkış / oturum |
| `/api/blogs` | Public bloglar + admin blog işlemleri |
| `/api/categories` | Kategori endpoint’leri |

Admin işlemleri kimlik doğrulama ve admin yetkisi ister.

## Proje yapısı

```text
prisma/         # Schema, migration ve seed
src/
  controllers/  # İş mantığı
  routes/       # Express rotaları
  middleware/   # Auth / yetki
  lib/          # Prisma client
  utils/        # JWT, slugify vb.
```

## İlişkili repo

Frontend: [blog-project-frontend](https://github.com/yahya308/blog-project-frontend)
