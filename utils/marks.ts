import { MARK_EXCLUDED, MARK_TAG, OVERLAY_ATTR, STYLE_ATTR, isExcluded, textNodes } from './dom';
import { keywordRanges, type Range } from './keywords';

export const MARK_ATTR = 'data-xmas-keyword';
/** 눈덩이를 맞아 눈에 덮인 표시(MAIN-8) */
export const SNOW_ATTR = 'data-xmas-snow';
/** 눈덩이가 날아가는 중(중복 클릭 방지) */
export const HIT_ATTR = 'data-xmas-hit';

/**
 * 표시 스타일(MAIN-7): 빨간색, 초당 3회 이하로 깜빡임(주기 1초), inline, 여백·테두리 0.
 * prefers-reduced-motion 과 무관하게 깜빡인다(사람 결정). 색은 고정하고 opacity 만 바꿔
 * 어느 시점에 계산된 스타일을 읽어도 빨간색이다.
 */
export const MARK_CSS = `
${MARK_TAG}[${MARK_ATTR}] {
  color: #e00000 !important;
  -webkit-text-fill-color: #e00000 !important;
  display: inline !important;
  padding: 0 !important;
  margin: 0 !important;
  border: 0 none !important;
  background: none !important;
  font: inherit !important;
  text-decoration: inherit !important;
  cursor: pointer !important;
  animation: xmas-off-blink 1s steps(1, end) infinite !important;
}
@keyframes xmas-off-blink {
  50% { opacity: 0.2; }
}
${MARK_TAG}[${MARK_ATTR}][${SNOW_ATTR}] {
  animation: none !important;
  opacity: 1 !important;
  color: transparent !important;
  -webkit-text-fill-color: transparent !important;
  text-shadow: none !important;
  cursor: default !important;
  border-radius: 0.3em !important;
  background:
    radial-gradient(circle at 20% 30%, #dfeaf5 0 12%, transparent 13%),
    radial-gradient(circle at 70% 65%, #e6eef7 0 10%, transparent 11%),
    radial-gradient(circle at 45% 80%, #edf3f9 0 8%, transparent 9%),
    #ffffff !important;
  box-shadow: 0 0 0 0.12em #ffffff, 0 0.08em 0.2em 0.1em rgba(90, 120, 150, 0.35) !important;
  -webkit-box-decoration-break: clone !important;
  box-decoration-break: clone !important;
}
`;

export function ensureStyle(doc: Document = document) {
  if (doc.querySelector(`style[${STYLE_ATTR}]`)) return;
  const style = doc.createElement('style');
  style.setAttribute(STYLE_ATTR, '');
  style.textContent = MARK_CSS;
  (doc.head ?? doc.documentElement).append(style);
}

interface Group {
  /** 표시 전의 원래 텍스트 노드(복원 때 같은 노드를 되돌린다) */
  orig: Text;
  /** orig 를 대신해 DOM 에 들어간 조각(텍스트 노드와 표시 요소) */
  pieces: Node[];
  text: string;
  ranges: Range[];
}

const sameRanges = (a: Range[], b: Range[]) =>
  a.length === b.length && a.every((r, i) => r.start === b[i]!.start && r.end === b[i]!.end);

/** 키워드 표시와 복원: 수동 제거는 깜빡임(MAIN-7), 자동 제거는 처음부터 눈 덮임 */
export class Marker {
  private groups: Group[] = [];
  private creditedText = new WeakMap<Text, string>();
  private pieces = new WeakSet<Node>();

  get size() {
    return this.groups.length;
  }

  private wrap(node: Text, ranges: Range[], snowed: boolean) {
    const doc = node.ownerDocument;
    const text = node.data;
    const pieces: Node[] = [];
    let at = 0;
    for (const r of ranges) {
      if (r.start > at) pieces.push(doc.createTextNode(text.slice(at, r.start)));
      const mark = doc.createElement(MARK_TAG);
      mark.setAttribute(MARK_ATTR, '');
      if (snowed) mark.setAttribute(SNOW_ATTR, '');
      mark.textContent = text.slice(r.start, r.end);
      pieces.push(mark);
      at = r.end;
    }
    if (at < text.length) pieces.push(doc.createTextNode(text.slice(at)));
    for (const p of pieces) this.pieces.add(p);
    node.replaceWith(...pieces);
    this.groups.push({ orig: node, pieces, text, ranges });
  }

  /** snowed: 자동 제거처럼 처음부터 눈으로 덮어 표시한다(깜빡임·눈덩이 없음). */
  process(root: Node, categories: readonly boolean[], snowed = false): number {
    let marked = 0;
    for (const t of textNodes(root)) {
      if (!t.isConnected || this.pieces.has(t)) continue;
      if (isExcluded(t.parentElement, MARK_EXCLUDED)) continue;
      const ranges = keywordRanges(t.data, categories);
      if (ranges.length) {
        this.wrap(t, ranges, snowed);
        if (snowed && this.creditedText.get(t) !== t.data) {
          this.creditedText.set(t, t.data);
          marked++;
        }
      }
    }
    return marked;
  }

  private restore(g: Group) {
    const first = g.pieces.find((p) => p.isConnected);
    if (first) {
      g.orig.data = g.pieces.map((p) => p.textContent ?? '').join('');
      first.parentNode!.insertBefore(g.orig, first);
    }
    for (const p of g.pieces) {
      this.pieces.delete(p);
      if (p.isConnected) p.parentNode!.removeChild(p);
    }
  }

  /** 표시 범위가 바뀌는 것만 원문으로 되돌린다. 그대로인 표시(눈 덮임 포함)는 유지한다. */
  reconcile(categories: readonly boolean[]) {
    this.groups = this.groups.filter((g) => {
      if (g.pieces.some((p) => p.isConnected) && sameRanges(keywordRanges(g.text, categories), g.ranges)) return true;
      this.restore(g);
      return false;
    });
  }

  restoreAll() {
    for (const g of this.groups.reverse()) this.restore(g);
    this.groups = [];
  }
}

/** 눈덩이 GIF(320×200, 1.53초 1회 재생). 세 GIF 모두 프레임 한가운데에서 부딪힌다. */
export const SNOWBALLS = [
  '/snowball/snowball-01-arc-splat.gif',
  '/snowball/snowball-02-front-splat.gif',
  '/snowball/snowball-03-diagonal-splat.gif',
] as const;
const GIF_W = 320;
const GIF_H = 200;
/** 눈덩이가 부딪히는 프레임(15번째, 0.6초)에 맞춰 눈을 덮는다. */
export const IMPACT_MS = 600;
export const GIF_MS = 1530;

let shot = 0;

/**
 * 표시 요소에 눈덩이를 던진다(MAIN-8). 무작위 GIF 하나를 키워드 위에 겹쳐 한 번 재생하고 지운다.
 * 페이지 레이아웃에 영향이 없도록 문서 위에 절대 위치로 띄운다.
 */
export function throwSnowball(mark: Element, urls: readonly string[], random: () => number = Math.random) {
  if (mark.hasAttribute(SNOW_ATTR) || mark.hasAttribute(HIT_ATTR)) return;
  mark.setAttribute(HIT_ATTR, '');
  const doc = mark.ownerDocument;
  const win = doc.defaultView!;
  const rect = mark.getBoundingClientRect();
  const img = doc.createElement('img');
  img.setAttribute(OVERLAY_ATTR, '');
  img.alt = '';
  img.setAttribute('aria-hidden', 'true');
  // 같은 GIF 를 다시 던져도 처음부터 재생되도록 주소를 매번 바꾼다.
  img.src = `${urls[Math.floor(random() * urls.length) % urls.length]}?shot=${++shot}`;
  const style: Record<string, string> = {
    position: 'absolute',
    left: `${rect.left + win.scrollX + rect.width / 2 - GIF_W / 2}px`,
    top: `${rect.top + win.scrollY + rect.height / 2 - GIF_H / 2}px`,
    width: `${GIF_W}px`,
    height: `${GIF_H}px`,
    'max-width': 'none',
    'max-height': 'none',
    margin: '0',
    padding: '0',
    border: '0',
    background: 'none',
    'pointer-events': 'none',
    'z-index': '2147483647',
    'image-rendering': 'pixelated',
  };
  for (const [k, v] of Object.entries(style)) img.style.setProperty(k, v, 'important');
  doc.documentElement.append(img);
  win.setTimeout(() => {
    mark.removeAttribute(HIT_ATTR);
    mark.setAttribute(SNOW_ATTR, '');
  }, IMPACT_MS);
  win.setTimeout(() => img.remove(), GIF_MS + 100);
  return img;
}

/** 클릭 대상에서 표시 요소를 찾는다. */
export const markFromEvent = (e: Event): Element | null =>
  e.target instanceof Element ? e.target.closest(`${MARK_TAG}[${MARK_ATTR}]`) : null;
