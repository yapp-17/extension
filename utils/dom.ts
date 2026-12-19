/** 이 확장이 페이지에 넣는 요소 */
export const MARK_TAG = 'xmas-off-mark';
export const OVERLAY_ATTR = 'data-xmas-overlay';
export const STYLE_ATTR = 'data-xmas-style';

/** 텍스트 대체(MAIN-3)에서 건드리지 않는 요소 */
export const TEXT_EXCLUDED = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'NOSCRIPT']);

/** 수동 제거 표시(MAIN-7)에서 건드리지 않는 요소: 렌더링되지 않거나 요소를 넣을 수 없는 곳 */
export const MARK_EXCLUDED = new Set([
  ...TEXT_EXCLUDED,
  'TITLE',
  'OPTION',
  'SELECT',
  'TEMPLATE',
  MARK_TAG.toUpperCase(),
]);

const HTML_NS = 'http://www.w3.org/1999/xhtml';

/** el 또는 조상이 제외 대상·편집 가능 영역·확장이 만든 요소이면 true */
export function isExcluded(el: Element | null, tags: Set<string>): boolean {
  for (let e = el; e; e = e.parentElement) {
    if (tags.has(e.tagName)) return true;
    if (e.namespaceURI !== HTML_NS) return true; // SVG·MathML 안의 텍스트
    if (e.hasAttribute(OVERLAY_ATTR) || e.hasAttribute(STYLE_ATTR)) return true;
    const ce = e.getAttribute('contenteditable');
    if (ce !== null && ce !== 'false') return true;
  }
  return false;
}

/** root(문서·요소·텍스트 노드) 아래의 텍스트 노드 */
export function textNodes(root: Node): Text[] {
  if (root.nodeType === Node.TEXT_NODE) return [root as Text];
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return [];
  const doc = root.ownerDocument ?? (root as Document);
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const out: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) out.push(n as Text);
  return out;
}
