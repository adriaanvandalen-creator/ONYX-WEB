import "server-only";
import DOMPurify from "isomorphic-dompurify";

const TAGS = ["p", "br", "hr", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li", "blockquote", "code", "pre", "img", "figure", "figcaption"];

/** Allow-list for editor HTML. Runs before saving and again before rendering. */
export function sanitizeHtml(html: string) {
  const clean = DOMPurify.sanitize(html, { ALLOWED_TAGS: TAGS, ALLOWED_ATTR: ["href", "src", "alt", "title", "width", "height"], ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|\/(?!\/)|#|media:)/i });
  return clean.replace(/<a href="(https?:[^"]+)"/g, '<a target="_blank" rel="noopener noreferrer nofollow" href="$1"');
}
