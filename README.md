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
```

| Değişken | Açıklama |
|---|---|
| `PORT` | API portu (varsayılan `5000`) |
| `DATABASE_URL` | PostgreSQL bağlantı dizisi |
| `JWT_SECRET` | JWT imzalama anahtarı |
| `FRONTEND_URL` | CORS için frontend origin |
| `NODE_ENV` | `development` / `production` |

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
