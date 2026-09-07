import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { generateBlogDraftWithAi, BlogGenerationError } from "../src/services/blog-generation.service.js";
import { createBlogDraftSchema } from "../src/services/blog-generation.schema.js";

const careerId = "11111111-1111-4111-8111-111111111111";
const categories = [{ id: careerId, name: "Kariyer", description: "Unrelated category instructions" }];
const prompt = "Matriks Finansal Teknolojiler şirketinde stajımın son günü geride kaldı. Bana çok şey kattı.";
const validDraft = {
  title: "Matriks'teki Stajımın Ardından",
  excerpt: "Stajım sona ererken geriye kalan duygularım ve bu sürecin benim için anlamı.",
  contentHtml: "<p>Matriks Finansal Teknolojiler şirketindeki stajımın son günü geride kaldı. Bu süreç bana çok şey kattı.</p><p>Geriye dönüp baktığımda, benim için değerli bir deneyimi tamamlamış olmanın mutluluğunu yaşıyorum.</p>",
  coverImageQuery: "office desk notebook",
  contentImages: [],
  seoTitle: "Matriks'teki Stajımın Ardından",
  seoDescription: "Matriks Finansal Teknolojiler şirketindeki stajımın ardından hissettiklerim ve bu deneyimin benim için anlamı.",
  seoKeywords: ["staj deneyimi", "Matriks", "kariyer"],
  categoryIds: [careerId],
};

function environment(t: TestContext) {
  const names = ["GEMINI_API_KEY", "GOOGLE_API_KEY", "GEMINI_MODEL", "PEXELS_API_KEY"];
  const original = names.map((name) => [name, process.env[name]] as const);
  process.env.GEMINI_API_KEY = "test-gemini-key";
  process.env.GOOGLE_API_KEY = "test-google-key";
  process.env.GEMINI_MODEL = "gemini-3.6-flash";
  delete process.env.PEXELS_API_KEY;
  t.after(() => {
    for (const [name, value] of original) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
}

function modelResponse(text: string) {
  return Response.json({
    id: "test-interaction", model: "gemini-3.6-flash", status: "completed",
    steps: [{ type: "model_output", content: [{ type: "text", text }] }],
  });
}

test("short personal drafts are valid; foreign categories and excessive image plans are rejected", () => {
  const schema = createBlogDraftSchema([careerId]);
  assert.equal(schema.safeParse(validDraft).success, true);
  assert.equal(schema.safeParse({ ...validDraft, categoryIds: ["unknown"] }).success, false);
  assert.equal(schema.safeParse({ ...validDraft, contentImages: Array(3).fill({ query: "office desk", afterParagraph: 1 }) }).success, false);
});

test("generation uses the current key/model, preserves form fields and strips model images and unsafe HTML", async (t) => {
  environment(t);
  process.env.GEMINI_MODEL = "gemini-3.7-flash";
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    calls++;
    const request = new Request(input, init);
    assert.equal(new URL(request.url).hostname, "generativelanguage.googleapis.com");
    assert.equal(request.headers.get("x-goog-api-key"), "test-gemini-key");
    const body = await request.json();
    assert.equal(body.model, "gemini-3.7-flash");
    assert.equal(body.store, false);
    assert.equal(body.previous_interaction_id, undefined);
    assert.equal(JSON.parse(body.input).request, prompt);
    assert.deepEqual(JSON.parse(body.input).availableCategories, [{ id: careerId, name: "Kariyer" }]);
    return modelResponse(JSON.stringify({
      ...validDraft,
      contentHtml: validDraft.contentHtml + '<img src="https://invented.example/image.jpg" onerror="alert(1)"><script>alert(1)</script>',
      categoryIds: [careerId, careerId],
      seoKeywords: ["staj deneyimi", "Matriks", "kariyer", "KARİYER"],
    }));
  });
  const draft = await generateBlogDraftWithAi({ prompt, categories });
  assert.equal(calls, 1);
  assert.equal(draft.title, validDraft.title);
  assert.equal(draft.seoTitle, validDraft.seoTitle);
  assert.deepEqual(draft.categoryIds, [careerId]);
  assert.equal(draft.seoKeywords.length, 3);
  assert.doesNotMatch(draft.contentHtml, /img|script|onerror|invented/);
  assert.equal(draft.coverImageUrl, null);
  assert.ok(draft.warnings.length);
});

test("invalid JSON is retried once with feedback and the original request", async (t) => {
  environment(t);
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const body = await request.json();
    const userInput = JSON.parse(body.input);
    assert.equal(userInput.request, prompt);
    if (++calls === 1) return modelResponse("{broken");
    assert.ok(userInput.validationFeedback.length);
    return modelResponse(JSON.stringify(validDraft));
  });
  const draft = await generateBlogDraftWithAi({ prompt, categories });
  assert.equal(calls, 2);
  assert.equal(draft.title, validDraft.title);
});

test("persistent schema failures stop after two attempts", async (t) => {
  environment(t);
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return modelResponse(JSON.stringify({ ...validDraft, categoryIds: ["unknown"] }));
  });
  await assert.rejects(generateBlogDraftWithAi({ prompt, categories }), BlogGenerationError);
  assert.equal(calls, 2);
});

test("quota failures are not retried and do not expose provider messages", async (t) => {
  environment(t);
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json({ error: { code: 429, status: "RESOURCE_EXHAUSTED", message: "private-provider-detail" } }, { status: 429 });
  });
  await assert.rejects(generateBlogDraftWithAi({ prompt, categories }), (error: unknown) => {
    assert.ok(error instanceof BlogGenerationError);
    assert.equal(error.statusCode, 503);
    assert.match(error.message, /kota/);
    assert.doesNotMatch(error.message, /private-provider-detail/);
    return true;
  });
  assert.equal(calls, 1);
});

test("missing configuration does not crash module loading or call external APIs", async (t) => {
  environment(t);
  delete process.env.GEMINI_API_KEY;
  delete process.env.GOOGLE_API_KEY;
  t.mock.method(globalThis, "fetch", async () => { throw new Error("Must not call the API"); });
  await assert.rejects(generateBlogDraftWithAi({ prompt, categories }), /GEMINI_API_KEY/);
  await assert.rejects(generateBlogDraftWithAi({ prompt, categories: [] }), /kategori/);
});

test("invalid API keys get an actionable error even when the provider returns HTTP 400", async (t) => {
  environment(t);
  t.mock.method(globalThis, "fetch", async () => Response.json({
    error: { code: 400, status: "INVALID_ARGUMENT", message: "API key not valid. Please pass a valid API key." },
  }, { status: 400 }));
  await assert.rejects(generateBlogDraftWithAi({ prompt, categories }), (error: unknown) => {
    assert.ok(error instanceof BlogGenerationError);
    assert.equal(error.statusCode, 503);
    assert.match(error.message, /GEMINI_API_KEY/);
    return true;
  });
});
