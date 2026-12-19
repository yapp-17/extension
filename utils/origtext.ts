/**
 * 텍스트 대체 스크립트가 바꾸기 전의 원문을 요소별로 보관한다.
 * 같은 확장의 콘텐츠 스크립트는 같은 격리 세계를 공유하므로 globalThis 의 WeakMap 으로 공유한다.
 */
const KEY = Symbol.for('xmas.origText');
type Store = WeakMap<Element, string[]>;

function store(): Store {
  const g = globalThis as unknown as Record<symbol, Store | undefined>;
  return (g[KEY] ??= new WeakMap());
}

/** 텍스트 노드가 바뀌기 전에 호출: 링크·figcaption 조상에 원문을 기록한다. */
export function recordOriginal(node: Node, text: string): void {
  for (let e = node.parentElement; e; e = e.parentElement) {
    if (e.tagName === 'A' || e.tagName === 'FIGCAPTION') {
      const s = store();
      const l = s.get(e);
      if (l) l.push(text);
      else s.set(e, [text]);
    }
  }
}

export function originalTexts(el: Element): string[] {
  return store().get(el) ?? [];
}
