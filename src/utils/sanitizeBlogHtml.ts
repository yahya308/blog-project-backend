import sanitizeHtml from "sanitize-html";

const allowedTags = [
  "p",
  "br",
  "hr",

  "h2",
  "h3",
  "h4",

  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",

  "blockquote",

  "ul",
  "ol",
  "li",

  "pre",
  "code",

  "a",
  "img",
  "figure",
  "figcaption",

  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
];

export const sanitizeBlogHtml = (
  html: string,
  { allowImages = true }: { allowImages?: boolean } = {},
): string => {
  return sanitizeHtml(html, {
    /*
     * Yalnızca blog içeriğinde ihtiyaç duyduğumuz
     * HTML etiketlerini koruyoruz.
     */
    allowedTags: allowImages
      ? allowedTags
      : allowedTags.filter((tag) => !["img", "figure", "figcaption"].includes(tag)),

    /*
     * Her etiket üzerinde hangi attribute'ların
     * korunabileceğini belirliyoruz.
     *
     * onclick, onerror, onload gibi event attribute'ları
     * burada olmadığı için otomatik olarak silinir.
     */
    allowedAttributes: {
      a: ["href", "title"],

      img: ["src", "alt", "title", "width", "height", "loading"],

      code: ["class"],

      pre: ["class"],

      th: ["colspan", "rowspan"],

      td: ["colspan", "rowspan"],
    },

    // The visual editor drops loading on serialization; restore it on save.
    transformTags: {
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, loading: "lazy" },
      }),
    },

    /*
     * Linklerde HTTP, HTTPS ve e-posta bağlantılarına
     * izin veriyoruz.
     */
    allowedSchemesByTag: {
      a: ["http", "https", "mailto"],

      /*
       * Blog görsellerinde yalnızca HTTPS kaynakları
       * kabul ediyoruz.
       */
      img: ["https"],
    },

    /*
     * //example.com/image.jpg biçimindeki protokolsüz
     * URL'leri kabul etmiyoruz.
     */
    allowProtocolRelative: false,
  });
};
