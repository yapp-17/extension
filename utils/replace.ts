import { shouldReplace } from './keywords';
import { recordOriginal } from './origtext';
import type { Settings } from './settings';

/** 대체 문구(실제 내용은 추후 확정). 어떤 카테고리 키워드도 포함하지 않는다. */
export const REPLACEMENT_TEXT = '차단된 콘텐츠입니다';

const EXCLUDED = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'NOSCRIPT']);
const INLINE = new Set([
  'SPAN', 'B', 'I', 'EM', 'STRONG', 'SMALL', 'U', 'S', 'MARK', 'CODE', 'SUB', 'SUP', 'ABBR',
  'CITE', 'Q', 'TIME', 'FONT', 'BDI', 'BDO', 'DFN', 'KBD', 'SAMP', 'VAR', 'WBR', 'BR', 'DEL', 'INS',
]);

function isExcluded(el: Element | null): boolean {
  for (let e = el; e; e = e.parentElement) {
    if (EXCLUDED.has(e.tagName)) return true;
    const ce = e.getAttribute('contenteditable');
    if (ce !== null && ce !== 'false') return true;
  }
  return false;
}

function closestBlock(node: Node): Element | null {
  let e = node.parentElement;
  while (e && INLINE.has(e.tagName)) e = e.parentElement;
  return e;
}

function hasBlockDescendant(el: Element): boolean {
  for (const c of Array.from(el.querySelectorAll('*'))) if (!INLINE.has(c.tagName)) return true;
  return false;
}

function processText(node: Text, settings: Settings): void {
  const el = node.parentElement;
  if (!el || isExcluded(el)) return;
  if (!shouldReplace(node.data, settings)) return;
  recordOriginal(node, node.data);
  const block = closestBlock(node);
  if (!block || block === document.documentElement || block === document.body || isExcluded(block)) {
    node.data = REPLACEMENT_TEXT;
    return;
  }
  if (hasBlockDescendant(block)) {
    // 하위 블록(형제 문장)을 지우지 않도록 해당 텍스트만 바꾼다.
    node.data = REPLACEMENT_TEXT;
  } else {
    block.textContent = REPLACEMENT_TEXT;
  }
}

/** root 아래의 모든 텍스트에 규칙을 적용한다. */
export function processTree(root: Node, settings: Settings): void {
  if (!settings.enabled) return;
  if (root.nodeType === Node.TEXT_NODE) {
    processText(root as Text, settings);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n as Text);
  for (const t of texts) if (t.isConnected) processText(t, settings);
}

/** 이후 추가·변경되는 DOM 도 처리한다. */
export function observe(settings: Settings): MutationObserver {
  const mo = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') processTree(r.target, settings);
      else r.addedNodes.forEach((n) => n.isConnected && processTree(n, settings));
    }
  });
  mo.observe(document, { childList: true, subtree: true, characterData: true });
  return mo;
}
