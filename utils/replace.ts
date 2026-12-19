import { TEXT_EXCLUDED, isExcluded, textNodes } from './dom';
import { shouldReplace } from './keywords';
import { recordOriginal } from './origtext';
import type { Settings } from './settings';

/** 대체 문구(MAIN-3). 어떤 카테고리 키워드도 포함하지 않는다. */
export const REPLACEMENT_TEXT = '차단된 콘텐츠입니다';

const INLINE = new Set([
  'SPAN', 'B', 'I', 'EM', 'STRONG', 'SMALL', 'U', 'S', 'MARK', 'CODE', 'SUB', 'SUP', 'ABBR',
  'CITE', 'Q', 'TIME', 'FONT', 'BDI', 'BDO', 'DFN', 'KBD', 'SAMP', 'VAR', 'WBR', 'BR', 'DEL', 'INS',
]);

function closestBlock(node: Node): Element | null {
  let e = node.parentElement;
  while (e && INLINE.has(e.tagName)) e = e.parentElement;
  return e;
}

function hasBlockDescendant(el: Element): boolean {
  for (const c of Array.from(el.querySelectorAll('*'))) if (!INLINE.has(c.tagName)) return true;
  return false;
}

/**
 * 블록 단위 대체: 원래 자식 노드를 그대로 보관했다가 복원 때 되돌린다(같은 요소·같은 자식, MAIN-5).
 * 노드 단위 대체: 하위 블록이 있어 블록 전체를 못 바꿀 때 그 텍스트 노드만 바꾼다.
 */
type Rec =
  | { kind: 'block'; el: Element; saved: Node[]; original: string; filler: Text }
  | { kind: 'node'; node: Text; original: string };

/** 자동 제거의 텍스트 대체와 복원(MAIN-3·5) */
export class TextReplacer {
  private recs: Rec[] = [];
  private blocks = new WeakSet<Element>();
  private ours = new WeakSet<Text>();

  get size() {
    return this.recs.length;
  }

  private processText(node: Text, s: Settings) {
    if (this.ours.has(node)) return;
    const el = node.parentElement;
    if (!el || isExcluded(el, TEXT_EXCLUDED)) return;
    if (!shouldReplace(node.data, s)) return;
    recordOriginal(node, node.data);
    const block = closestBlock(node);
    const whole =
      block &&
      block !== document.documentElement &&
      block !== document.body &&
      !isExcluded(block, TEXT_EXCLUDED) &&
      !this.blocks.has(block) &&
      !hasBlockDescendant(block);
    if (whole) {
      const filler = document.createTextNode(REPLACEMENT_TEXT);
      this.recs.push({ kind: 'block', el: block, saved: Array.from(block.childNodes), original: block.textContent ?? '', filler });
      this.blocks.add(block);
      this.ours.add(filler);
      block.replaceChildren(filler);
    } else {
      // 하위 블록(형제 문장)을 지우지 않도록 이 텍스트만 바꾼다.
      this.recs.push({ kind: 'node', node, original: node.data });
      this.ours.add(node);
      node.data = REPLACEMENT_TEXT;
    }
  }

  /** root 아래의 텍스트에 규칙을 적용한다. 이미 대체한 것은 다시 대체하지 않는다. */
  process(root: Node, s: Settings) {
    if (!s.enabled) return;
    for (const t of textNodes(root)) if (t.isConnected) this.processText(t, s);
  }

  private restore(r: Rec) {
    if (r.kind === 'block') {
      this.blocks.delete(r.el);
      this.ours.delete(r.filler);
      r.el.replaceChildren(...r.saved);
    } else {
      this.ours.delete(r.node);
      r.node.data = r.original;
    }
  }

  /** 바뀐 설정으로는 대체하지 않을 것만 원문으로 되돌린다. */
  reconcile(s: Settings) {
    this.recs = this.recs.filter((r) => {
      if (shouldReplace(r.original, s)) return true;
      this.restore(r);
      return false;
    });
  }

  restoreAll() {
    // 안쪽(나중에 대체한 것)부터 되돌린다.
    for (const r of this.recs.reverse()) this.restore(r);
    this.recs = [];
  }
}
