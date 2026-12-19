import { shouldReplace } from './keywords';
import type { Settings } from './settings';

/** 대체 문구(실제 내용은 추후 확정). 어떤 카테고리 키워드도 포함하지 않는다. */
export const REPLACEMENT_TEXT = '차단된 콘텐츠입니다';

const EXCLUDED = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'NOSCRIPT']);
const INLINE = new Set([
  'SPAN', 'B', 'I', 'EM', 'STRONG', 'SMALL', 'U', 'S', 'MARK', 'CODE', 'SUB', 'SUP', 'ABBR',
  'CITE', 'Q', 'TIME', 'FONT', 'BDI', 'BDO', 'DFN', 'KBD', 'SAMP', 'VAR', 'WBR', 'BR', 'DEL', 'INS',
]);

/** 블록 대체: 원래 자식 노드들을 그대로 보관한다(복원 시 같은 노드를 되돌린다). */
interface BlockRecord {
  kind: 'block';
  el: Element;
  children: Node[];
  text: string;
  placed: Text;
}
/** 텍스트 노드 단독 대체 */
interface TextRecord {
  kind: 'text';
  node: Text;
  original: string;
}
type Rec = BlockRecord | TextRecord;

/** 이 확장이 대체한 항목. 복원 대상 판단에 쓴다. */
const records = new Set<Rec>();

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
  if (node.data === REPLACEMENT_TEXT) return;
  if (!shouldReplace(node.data, settings)) return;
  const block = closestBlock(node);
  if (!block || block === document.documentElement || block === document.body || isExcluded(block) || hasBlockDescendant(block)) {
    // 하위 블록(형제 문장)을 지우지 않도록 해당 텍스트만 바꾼다.
    records.add({ kind: 'text', node, original: node.data });
    node.data = REPLACEMENT_TEXT;
    return;
  }
  const text = block.textContent ?? '';
  const children = Array.from(block.childNodes);
  const placed = document.createTextNode(REPLACEMENT_TEXT);
  block.replaceChildren(placed);
  records.add({ kind: 'block', el: block, children, text, placed });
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

/**
 * 대체했던 항목 중 현재 설정에서 더 이상 대체 대상이 아닌 것을 원문으로 복원한다.
 * 같은 DOM 요소를 두고 내용(원래 자식 노드)만 되돌린다.
 */
export function restore(settings: Settings): void {
  for (const r of Array.from(records)) {
    if (r.kind === 'block') {
      if (!r.el.isConnected || r.el.childNodes.length !== 1 || r.el.firstChild !== r.placed) {
        records.delete(r); // 페이지가 직접 바꿨거나 제거됨: 건드리지 않는다
        continue;
      }
      if (shouldReplace(r.text, settings)) continue;
      r.el.replaceChildren(...r.children);
    } else {
      if (!r.node.isConnected || r.node.data !== REPLACEMENT_TEXT) {
        records.delete(r);
        continue;
      }
      if (shouldReplace(r.original, settings)) continue;
      r.node.data = r.original;
    }
    records.delete(r);
  }
}

/** 설정에 맞춰 문서 전체를 복원 후 재대체한다. */
export function applySettings(settings: Settings): void {
  restore(settings);
  processTree(document, settings);
}

/** 이후 추가·변경되는 DOM 도 처리한다. 항상 getSettings() 의 최신 설정을 쓴다. */
export function observe(getSettings: () => Settings): MutationObserver {
  const mo = new MutationObserver((list) => {
    const settings = getSettings();
    for (const r of list) {
      if (r.type === 'characterData') processTree(r.target, settings);
      else r.addedNodes.forEach((n) => n.isConnected && processTree(n, settings));
    }
  });
  mo.observe(document, { childList: true, subtree: true, characterData: true });
  return mo;
}
