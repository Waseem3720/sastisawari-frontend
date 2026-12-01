import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import translations from "../data/translations.js";
import uiDictionary from "../data/uiDictionary.js";
import urduData from "../data/urduData.js";
import useLanguage from "../store/languageStore.js";

/**
 * Urdu select hone par pura page content foran Urdu mein badal deta hai
 * (sidebar/topbar t() use karte hain, baqi pages yeh DOM level translator).
 */

const dictionary = (() => {
  const map = new Map();
  const merged = { ...translations.ur, ...uiDictionary, ...urduData };
  Object.entries(merged).forEach(([english, urdu]) => {
    const key = english.trim().toLowerCase().replace(/\s+/g, " ");
    if (key && urdu) map.set(key, urdu);
  });
  return map;
})();

/* andar (sentence/data ke beech) badalne wale chhote lafz */
const WORD_KEYS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
  "jan",
  "feb",
  "mar",
  "apr",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
  "rs",
  "pts",
  "km",
  "hours",
  "minutes",
  "days",
  "other",
  "am",
  "pm",
  "pkr",
  "level",
  "tickets",
  "permissions",
  "dispatches",
  "alerts",
  "quetta",
  "lahore",
  "karachi",
  "islamabad",
  "rawalpindi",
  "multan",
  "peshawar",
  "hyderabad",
  "sialkot",
  "gujranwala",
  "faisalabad",
  "sargodha",
  "bahawalpur",
  "chiniot",
  "jhang",
  "mardan",
  "okara",
  "khuzdar",
  "khairpur",
  "shahdadkot",
  "burewala",
  "farooqabad",
  "samundri",
  "barikot",
  "london",
  "hudda",
  "quaidabad",
  "gulberg",
];

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* Lookbehind purane Safari / iOS WebViews mein SyntaxError deta hai — detect karke fallback (BUG-06). */
const SUPPORTS_LOOKBEHIND = (() => {
  try {
    new RegExp("(?<![a])b");
    return true;
  } catch {
    return false;
  }
})();

const buildRegex = (english) => {
  const source = escapeRegExp(english).replace(/\s+/g, "\\s+");
  return SUPPORTS_LOOKBEHIND
    ? new RegExp(`(?<![\\p{L}\\p{N}])${source}(?![\\p{L}\\p{N}])`, "giu")
    : new RegExp(`\\b${source}\\b`, "gi");
};

/* multi-word keys, lambe pehle — "Booking ID" "Booking" se pehle */
const phrasesByFirstWord = new Map();
[...dictionary.entries()]
  .filter(([english]) => english.includes(" ") && english.length > 3)
  .sort((a, b) => b[0].length - a[0].length)
  .forEach(([english, urdu]) => {
    const first = english.split(" ")[0];
    const list = phrasesByFirstWord.get(first) || [];
    list.push([buildRegex(english), urdu]);
    phrasesByFirstWord.set(first, list);
  });

/* single words (months, Rs, Km ...) */
const wordKeyMap = new Map();
WORD_KEYS.forEach((key) => {
  const urdu = dictionary.get(key);
  if (urdu) wordKeyMap.set(key, [buildRegex(key), urdu]);
});

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE", "NOSCRIPT"]);
const TRANSLATED_ATTRS = ["placeholder", "title", "aria-label", "alt"];

const textStore = new WeakMap();
const attrStore = new WeakMap();

function translateValue(raw) {
  if (!raw) return raw;
  const text = raw.trim();
  if (!text || !/[A-Za-z]/.test(text)) return raw;
  if (text.includes("@") || /^https?:/i.test(text)) return raw;

  const start = raw.indexOf(text);
  const leading = raw.slice(0, start);
  const trailing = raw.slice(start + text.length);

  const exact = dictionary.get(text.toLowerCase().replace(/\s+/g, " "));
  if (exact && exact !== text) return `${leading}${exact}${trailing}`;
  if (exact) return raw;

  const tokens = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const candidates = [];
  tokens.forEach((token) => {
    const phrases = phrasesByFirstWord.get(token);
    if (phrases) candidates.push(...phrases);
    const wordKey = wordKeyMap.get(token);
    if (wordKey) candidates.push(wordKey);
  });
  if (!candidates.length) return raw;

  let output = text;
  candidates
    .sort((a, b) => b[0].source.length - a[0].source.length)
    .forEach(([regex, urdu]) => {
      output = output.replace(regex, urdu);
    });

  return output === text ? raw : `${leading}${output}${trailing}`;
}

function translateTextNode(node) {
  const current = node.nodeValue;
  if (!current) return;
  const saved = textStore.get(node);
  if (saved && current === saved.ur) return;

  const translated = translateValue(current);
  textStore.set(node, { en: current, ur: translated });
  if (translated !== current) node.nodeValue = translated;
}

function translateAttributes(element) {
  if (!element.attributes) return;
  TRANSLATED_ATTRS.forEach((attr) => {
    const raw = element.getAttribute(attr);
    if (!raw || !/[A-Za-z]/.test(raw)) return;

    let saved = attrStore.get(element);
    if (!saved) {
      saved = new Map();
      attrStore.set(element, saved);
    }
    const previous = saved.get(attr);
    if (previous && previous.ur === raw) return;

    const translated = translateValue(raw);
    saved.set(attr, { en: raw, ur: translated });
    if (translated !== raw) element.setAttribute(attr, translated);
  });
}

function walk(node, restore) {
  if (!node) return;

  if (node.nodeType === 3) {
    const saved = textStore.get(node);
    if (restore) {
      if (saved && node.nodeValue === saved.ur) node.nodeValue = saved.en;
    } else {
      translateTextNode(node);
    }
    return;
  }

  if (node.nodeType !== 1) return;
  if (SKIP_TAGS.has(node.tagName) || node.hasAttribute("data-no-translate")) return;

  if (restore) {
    const saved = attrStore.get(node);
    if (saved) {
      saved.forEach((value, attr) => {
        if (node.getAttribute(attr) === value.ur) node.setAttribute(attr, value.en);
      });
    }
  } else {
    translateAttributes(node);
  }

  for (const child of node.childNodes) walk(child, restore);
}

export default function AutoTranslate() {
  const { lang } = useLanguage();
  const location = useLocation();

  useLayoutEffect(() => {
    if (lang !== "ur") {
      walk(document.body, true);
      return undefined;
    }

    walk(document.body, false);

    /* Sirf badle hue nodes walk karo — poora DOM har mutation par nahi (BUG-28). */
    let queued = [];
    let frame = 0;

    const flush = () => {
      frame = 0;
      const targets = queued;
      queued = [];
      targets.forEach((target) => walk(target, false));
    };

    const schedule = (records) => {
      records.forEach((record) => {
        if (record.type === "childList") {
          if (record.addedNodes.length === 0) queued.push(record.target);
          record.addedNodes.forEach((node) => queued.push(node));
        } else {
          queued.push(record.target);
        }
      });
      if (frame) return;
      frame = requestAnimationFrame(flush);
    };

    const observer = new MutationObserver(schedule);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: TRANSLATED_ATTRS,
    });

    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [lang, location.pathname]);

  return null;
}
