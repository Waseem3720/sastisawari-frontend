/**
 * Rich text editor ka HTML sanitise karta hai (BUG-32).
 * Sirf formatting tags rakhta hai, scripts / event handlers / javascript: URLs hata deta hai.
 * Koi dependency nahi — browser ke DOMParser par chalta hai.
 */
const ALLOWED_TAGS = new Set([
  "P", "BR", "DIV", "SPAN", "B", "STRONG", "I", "EM", "U", "S", "STRIKE",
  "SUB", "SUP", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "LI",
  "BLOCKQUOTE", "A", "IMG", "FONT", "HR", "PRE", "CODE",
]);

const ALLOWED_ATTRS = new Set([
  "href", "src", "alt", "title", "style", "color", "size", "face", "class", "target", "rel",
]);

const SAFE_URL = /^(https?:|mailto:|tel:|\/|#|data:image\/(png|jpe?g|gif|webp);base64,)/i;

export default function sanitizeHtml(html) {
  if (typeof html !== "string" || !html) return "";
  if (typeof window === "undefined" || typeof window.DOMParser === "undefined") {
    return html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/ on\w+="[^"]*"/gi, "");
  }

  const doc = new window.DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const root = doc.body.firstElementChild;

  /* Pehle children sanitise hote hain, phir element unwrap hota hai.
     Warna disallowed wrapper (table/td/section) ke andar ke img onerror / javascript: links bach jate the (BUG-33). */
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) return;
      if (child.nodeType !== Node.ELEMENT_NODE) {
        child.remove(); // comments etc.
        return;
      }

      const element = child;
      walk(element);

      if (!ALLOWED_TAGS.has(element.tagName)) {
        element.replaceWith(...element.childNodes);
        return;
      }

      [...element.attributes].forEach((attribute) => {
        const name = attribute.name.toLowerCase();
        const value = attribute.value || "";

        if (!ALLOWED_ATTRS.has(name) || name.startsWith("on")) {
          element.removeAttribute(attribute.name);
          return;
        }
        if ((name === "href" || name === "src") && !SAFE_URL.test(value.trim())) {
          element.removeAttribute(attribute.name);
        }
      });

      if (element.tagName === "A") {
        element.setAttribute("target", "_blank");
        element.setAttribute("rel", "noreferrer noopener");
      }
    });
  };

  walk(root);
  return root.innerHTML;
}
