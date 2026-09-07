import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { addPexelsImagesToDraft } from "../src/services/blog-images.service.js";
import { searchPexelsImages, selectPexelsImage, type PexelsCoverImage } from "../src/services/pexels.service.js";
import { sanitizeBlogHtml } from "../src/utils/sanitizeBlogHtml.js";

function photo(id: number, alt: string): PexelsCoverImage {
  return {
    id, alt, imageUrl: `https://images.pexels.com/photos/${id}/photo.jpeg`,
    pexelsUrl: `https://www.pexels.com/photo/${id}/`,
    photographer: 'Photo "Author" <unsafe>', photographerUrl: "https://www.pexels.com/@author/",
  };
}

const photos = [photo(1, "Ocean sunset"), photo(2, 'Office desk with notebook "quoted"'), photo(3, "Notebook on office desk")];
const apiPhotos = photos.map((image) => ({
  id: image.id, alt: image.alt, url: image.pexelsUrl,
  photographer: image.photographer, photographer_url: image.photographerUrl,
  src: { landscape: image.imageUrl },
}));

function environment(t: TestContext) {
  const previous = process.env.PEXELS_API_KEY;
  process.env.PEXELS_API_KEY = "test-pexels-key";
  t.after(() => {
    if (previous === undefined) delete process.env.PEXELS_API_KEY;
    else process.env.PEXELS_API_KEY = previous;
  });
}

test("image selection ranks relevance, skips unrelated results and excludes duplicate photos", () => {
  assert.equal(selectPexelsImage(photos, "office desk notebook")?.id, 2);
  assert.equal(selectPexelsImage(photos, "office desk notebook", new Set([2]))?.id, 3);
  assert.equal(selectPexelsImage(photos, "mountain hiking trail"), null);
  assert.equal(selectPexelsImage([], "office desk"), null);
});

test("saving editor HTML restores lazy loading and removes unsafe image attributes", () => {
  const html = sanitizeBlogHtml('<p>Yazı.</p><img src="https://images.pexels.com/photos/2/photo.jpeg" onerror="alert(1)">');
  assert.match(html, /loading="lazy"/);
  assert.doesNotMatch(html, /onerror/);
});

test("search accepts only real HTTPS Pexels URLs and requests multiple candidates with a deadline", async (t) => {
  environment(t);
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    assert.equal(url.hostname, "api.pexels.com");
    assert.equal(url.searchParams.get("query"), "office desk");
    assert.equal(url.searchParams.get("per_page"), "12");
    assert.equal(request.headers.get("authorization"), "test-pexels-key");
    assert.ok(init?.signal);
    return Response.json({ photos: [
      ...apiPhotos,
      { ...apiPhotos[0], src: { landscape: "https://images.pexels.com.evil.example/photo.jpg" } },
      { ...apiPhotos[0], photographer_url: "javascript:alert(1)" },
    ] });
  });
  assert.equal((await searchPexelsImages(" office desk ")).length, 3);
});

test("images are inserted after original paragraphs, stay unique and keep escaped credits after sanitizing", async (t) => {
  environment(t);
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json({ photos: apiPhotos });
  });
  const result = await addPexelsImagesToDraft({
    contentHtml: "<p>İlk paragraf.</p><p>İkinci paragraf.</p>",
    coverImageQuery: "office desk notebook",
    contentImages: [{ query: "office desk notebook", afterParagraph: 1 }],
  });
  assert.equal(calls, 1);
  assert.equal(result.coverImageUrl, photos[1]!.imageUrl);
  assert.match(result.contentHtml, /İlk paragraf\.<\/p><img/);
  assert.ok(result.contentHtml.includes(photos[2]!.imageUrl));
  assert.equal((result.contentHtml.match(/<img /g) || []).length, 1);
  assert.match(result.contentHtml, /İkinci paragraf/);
  assert.match(result.contentHtml, /Temsili görsel/);
  assert.match(result.contentHtml, /www\.pexels\.com\/@author/);
  assert.match(result.contentHtml, /&lt;unsafe&gt;/);
  assert.doesNotMatch(result.contentHtml, /<unsafe>|<figure/);
  assert.equal(sanitizeBlogHtml(result.contentHtml), result.contentHtml);
  assert.deepEqual(result.warnings, []);
});

test("missing Pexels key and failed searches preserve the complete draft", async (t) => {
  environment(t);
  const input = {
    contentHtml: "<p>İçerik aynen korunmalı.</p>", coverImageQuery: "office desk",
    contentImages: [{ query: "office desk", afterParagraph: 1 }],
  };
  delete process.env.PEXELS_API_KEY;
  const missing = await addPexelsImagesToDraft(input);
  assert.equal(missing.contentHtml, input.contentHtml);
  assert.match(missing.warnings.join(" "), /PEXELS_API_KEY/);

  process.env.PEXELS_API_KEY = "test-key";
  t.mock.method(globalThis, "fetch", async () => Response.json({ private: "provider details" }, { status: 429 }));
  const failed = await addPexelsImagesToDraft(input);
  assert.equal(failed.contentHtml, input.contentHtml);
  assert.equal(failed.coverImageUrl, null);
  assert.match(failed.warnings.join(" "), /erişilemedi/);
  assert.doesNotMatch(failed.warnings.join(" "), /provider details/);
});

test("unrelated photos and invalid insertion positions leave no broken images", async (t) => {
  environment(t);
  t.mock.method(globalThis, "fetch", async () => Response.json({ photos: [apiPhotos[0]] }));
  const html = "<p>Yazının birinci paragrafı.</p>";
  const result = await addPexelsImagesToDraft({
    contentHtml: html, coverImageQuery: "office desk",
    contentImages: [{ query: "office desk", afterParagraph: 40 }],
  });
  assert.equal(result.contentHtml, html);
  assert.equal(result.coverImageUrl, null);
  assert.ok(result.warnings.length);
});
