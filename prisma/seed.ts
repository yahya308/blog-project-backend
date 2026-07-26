import "dotenv/config";
import argon2 from "argon2";
import prisma from "../src/lib/prisma.js";

const categories = [
  {
    name: "Teknoloji",
    slug: "teknoloji",
    description: "Yazılım, yapay zeka ve dijital üretim üzerine notlar.",
  },
  {
    name: "Yaşam",
    slug: "yasam",
    description: "Günlük hayatı daha sade ve bilinçli yaşamak üzerine.",
  },
  {
    name: "Seyahat",
    slug: "seyahat",
    description: "Şehirler, rotalar ve yolculuk deneyimleri.",
  },
  {
    name: "Kariyer",
    slug: "kariyer",
    description: "Öğrenme, üretkenlik ve yazılım kariyeri üzerine.",
  },
];

const sampleBlogs = [
  {
    title: "Yapay Zeka ile Geliştirici Deneyimini Yeniden Düşünmek",
    slug: "yapay-zeka-ile-gelistirici-deneyimi",
    categorySlugs: ["teknoloji", "kariyer"],
    coverImage:
      "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1600&q=80",
    excerpt:
      "Yapay zeka araçları kod yazmayı hızlandırıyor; asıl farkı doğru soruları sormak ve çıkan sonucu eleştirel biçimde incelemek yaratıyor.",
    seoTitle: "Yapay Zeka ve Yazılım Geliştirme",
    seoDescription:
      "Yapay zeka destekli araçların modern yazılım geliştirme alışkanlıklarını nasıl değiştirdiğine dair pratik bir değerlendirme.",
    seoKeywords: "yapay zeka, yazılım geliştirme, teknoloji, üretkenlik",
    publishedAt: new Date("2026-07-18T09:00:00.000Z"),
    content: `
<h2>Yeni çalışma arkadaşımız: yapay zeka</h2>
<p>Yapay zeka araçları artık yalnızca kod tamamlamıyor; fikirleri sınamak, hataları erken yakalamak ve teknik kararları görünür kılmak için de kullanılıyor.</p>
<p>Yine de hız tek başına kalite anlamına gelmiyor. Üretilen kodu okumak, test etmek ve bağlama uygunluğunu sorgulamak hâlâ geliştiricinin sorumluluğu.</p>
<blockquote>İyi araçlar kararlarımızın yerine geçmez; daha iyi karar vermemiz için alan açar.</blockquote>
<h2>Günlük akışta üç küçük alışkanlık</h2>
<ul>
  <li>İşi küçük ve doğrulanabilir parçalara bölmek.</li>
  <li>Her önerinin neden doğru olduğunu açıklatmak.</li>
  <li>Sonucu testler ve gerçek kullanıcı senaryolarıyla kontrol etmek.</li>
</ul>
<p>En verimli yaklaşım, yapay zekayı otomatik pilot değil; dikkatli bir yardımcı pilot olarak konumlandırmak.</p>
`.trim(),
  },
  {
    title: "Sabah Rutini: Günü Bilinçli Başlatmanın 5 Yolu",
    slug: "sabah-rutini-gunu-bilincli-baslatmak",
    categorySlugs: ["yasam"],
    coverImage:
      "https://images.unsplash.com/photo-1495360010541-f48722b34f7d?auto=format&fit=crop&w=1600&q=80",
    excerpt:
      "Küçük ama tutarlı sabah alışkanlıkları, gün boyunca odağı ve enerjiyi belirgin biçimde artırabilir.",
    seoTitle: "Daha Dengeli Bir Gün İçin Sabah Rutini",
    seoDescription:
      "Yoğun günlerde bile uygulanabilecek, sade ve sürdürülebilir beş sabah alışkanlığı.",
    seoKeywords: "sabah rutini, yaşam, alışkanlık, odak, motivasyon",
    publishedAt: new Date("2026-07-14T07:30:00.000Z"),
    content: `
<h2>Mükemmel değil, sürdürülebilir</h2>
<p>İyi bir sabah rutini uzun olmak zorunda değil. Önemli olan, güne başlarken zihne kısa bir geçiş alanı bırakmak.</p>
<ol>
  <li>İlk on dakika telefona bakmamak.</li>
  <li>Bir bardak su içmek.</li>
  <li>Beş dakikalık esneme yapmak.</li>
  <li>Günün tek önceliğini yazmak.</li>
  <li>Kısa bir sessizlik veya nefes molası vermek.</li>
</ol>
<blockquote>Disiplin, kusursuz olmak değil; tekrar tekrar geri dönebilmektir.</blockquote>
<p>Size uyan iki adımla başlayın. Rutin, hayatınızı zorlaştırmak yerine günün geri kalanını kolaylaştırmalı.</p>
`.trim(),
  },
  {
    title: "Kapadokya'da 3 Günlük Rota: Balonlardan Yeraltına",
    slug: "kapadokya-3-gunluk-seyahat-rotasi",
    categorySlugs: ["seyahat"],
    coverImage:
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1600&q=80",
    excerpt:
      "Gün doğumu balonları, vadiler ve yeraltı şehirleriyle dolu, kısa ama dengeli bir Kapadokya planı.",
    seoTitle: "Kapadokya İçin 3 Günlük Gezi Rotası",
    seoDescription:
      "Kapadokya'da üç güne sığan dengeli bir rota: Göreme, vadiler, gün batımı ve yeraltı şehirleri.",
    seoKeywords: "kapadokya, seyahat, rota, gezi, türkiye",
    publishedAt: new Date("2026-07-09T08:15:00.000Z"),
    content: `
<h2>1. gün: Göreme ve gün doğumu</h2>
<p>Sabahı balon manzarasıyla karşılayın. Ardından Göreme Açık Hava Müzesi ve çevredeki kısa yürüyüş rotaları için zaman ayırın.</p>
<h2>2. gün: Vadiler ve gün batımı</h2>
<p>Uçhisar'dan Güvercinlik Vadisi'ne uzanan rota, manzara ile yürüyüşü dengeliyor. Akşamı Güllüdere Vadisi'nde tamamlayabilirsiniz.</p>
<h2>3. gün: Derinkuyu ve Ihlara</h2>
<p>Son günü bir yeraltı şehri ve Ihlara Vadisi ile tamamlamak, bölgenin tarihini ve coğrafyasını birlikte görmeyi sağlıyor.</p>
<ul>
  <li>Rahat bir yürüyüş ayakkabısı alın.</li>
  <li>Sabah ve akşam için ince bir katman bulundurun.</li>
  <li>Yoğun dönemlerde rezervasyonları önceden yapın.</li>
</ul>
`.trim(),
  },
  {
    title: "İlk Yazılım Projesini Bitirmenin Sessiz Disiplini",
    slug: "ilk-yazilim-projesini-bitirmenin-sessiz-disiplini",
    categorySlugs: ["kariyer", "teknoloji"],
    coverImage:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1600&q=80",
    excerpt:
      "Yeni özellik eklemek kadar, kapsamı daraltmak ve çalışan bir sürümü tamamlamak da öğrenilmesi gereken bir beceri.",
    seoTitle: "İlk Yazılım Projesini Tamamlamak",
    seoDescription:
      "Kapsamı yönetmek, küçük teslimler yapmak ve ilk yazılım projesini gerçekten bitirmek için uygulanabilir öneriler.",
    seoKeywords: "yazılım kariyeri, proje, öğrenme, üretkenlik, geliştirici",
    publishedAt: new Date("2026-07-03T10:00:00.000Z"),
    content: `
<h2>Başlamak kolay, bitirmek öğretici</h2>
<p>İlk projelerde en büyük risk teknik zorluk değil, sürekli yeni fikir ekleyerek bitiş çizgisini uzaklaştırmaktır.</p>
<p>Önce tek bir kullanıcı akışını eksiksiz çalıştırın. Sonra hata durumlarını ve küçük ekranları düzeltin. Yeni özellikleri ancak bu temel sağlam olduğunda ekleyin.</p>
<h3>Bitirmeyi kolaylaştıran üç kural</h3>
<ul>
  <li>Her gün görülebilir bir küçük çıktı üretin.</li>
  <li>“Şimdilik değil” listesini ayrı tutun.</li>
  <li>Yayınlamadan önce temel akışları baştan sona deneyin.</li>
</ul>
<blockquote>Tamamlanan küçük bir proje, sonsuza kadar büyüyen büyük bir taslaktan daha çok şey öğretir.</blockquote>
`.trim(),
  },
];

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error("ADMIN_EMAIL ve ADMIN_PASSWORD tanımlanmalıdır.");
  }

  const passwordHash = await argon2.hash(adminPassword, {
    type: argon2.argon2id,
  });

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: "Yahya Baltacı",
      passwordHash,
      role: "ADMIN",
    },
    create: {
      name: "Yahya Baltacı",
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
    },
  });

  const previousAdmin = await prisma.user.findUnique({
    where: { email: "admin@example.com" },
    select: { id: true },
  });

  if (previousAdmin && previousAdmin.id !== admin.id) {
    await prisma.blog.updateMany({
      where: { authorId: previousAdmin.id },
      data: {
        authorId: admin.id,
        authorName: "Yahya Baltacı",
      },
    });

    await prisma.user.delete({
      where: { id: previousAdmin.id },
    });
  }

  const categoryIds = new Map<string, string>();
  for (const category of categories) {
    const savedCategory = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
      },
      create: category,
    });
    categoryIds.set(category.slug, savedCategory.id);
  }

  for (const blog of sampleBlogs) {
    const connections = blog.categorySlugs.map((categorySlug) => {
      const id = categoryIds.get(categorySlug);
      if (!id) {
        throw new Error(`Kategori bulunamadı: ${categorySlug}`);
      }
      return { id };
    });

    const commonData = {
      title: blog.title,
      content: blog.content,
      excerpt: blog.excerpt,
      coverImage: blog.coverImage,
      seoTitle: blog.seoTitle,
      seoDescription: blog.seoDescription,
      seoKeywords: blog.seoKeywords,
      authorName: "Yahya Baltacı",
      status: "YAYINDA" as const,
      publishedAt: blog.publishedAt,
      authorId: admin.id,
    };

    await prisma.blog.upsert({
      where: { slug: blog.slug },
      update: {
        ...commonData,
        categories: {
          set: connections,
        },
      },
      create: {
        ...commonData,
        slug: blog.slug,
        categories: {
          connect: connections,
        },
      },
    });
  }

  console.log(`Admin hazır: ${admin.email}`);
  console.log(`${sampleBlogs.length} örnek blog ve ${categories.length} kategori hazır.`);
}

main()
  .catch((error) => {
    console.error("Seed işlemi başarısız:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
