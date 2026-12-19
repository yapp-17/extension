import { matchCategories } from './keywords';
import type { Settings } from './settings';

export { matchCategories };

/** 대체 전 원본 속성(복원용) */
interface Original {
  src: string | null;
  srcset: string | null;
  sizes: string | null;
  sources: { el: Element; srcset: string | null; src: string | null }[];
}

const pictureOf = (img: HTMLImageElement) =>
  img.parentElement && img.parentElement.tagName === 'PICTURE' ? img.parentElement : null;

/** 이미지 메타데이터 신호 텍스트들(MAIN-4). 대체된 이미지는 원본 속성으로 판별한다. */
export function imageSignals(img: HTMLImageElement, orig?: Original): string[] {
  const s: string[] = [];
  const add = (v: string | null | undefined) => {
    if (v) s.push(v);
  };
  add(img.getAttribute('alt'));
  add(img.getAttribute('title'));
  add(orig ? orig.src : img.getAttribute('src'));
  add(orig ? orig.srcset : img.getAttribute('srcset'));
  if (orig) orig.sources.forEach((x) => add(x.srcset));
  else pictureOf(img)?.querySelectorAll('source').forEach((src) => add(src.getAttribute('srcset')));
  const a = img.closest('a');
  if (a) {
    add(a.getAttribute('href'));
    add(a.getAttribute('title'));
    add(a.textContent);
  }
  img.closest('figure')?.querySelectorAll('figcaption').forEach((c) => add(c.textContent));
  return s;
}

export function shouldReplace(img: HTMLImageElement, settings: Settings, orig?: Original): boolean {
  if (!settings.enabled) return false;
  const cats = new Set<number>();
  for (const t of imageSignals(img, orig)) matchCategories(t, 'url').forEach((i) => cats.add(i));
  return settings.categories.some((on, i) => on && cats.has(i));
}

const setAttr = (el: Element, name: string, v: string | null) =>
  v === null ? el.removeAttribute(name) : el.setAttribute(name, v);

/** 자동 제거의 이미지 대체와 복원(MAIN-4·5) */
export class ImageReplacer {
  private creditedSources = new WeakMap<HTMLImageElement, string>();
  private recs = new Map<HTMLImageElement, Original>();

  constructor(private placeholder: string) {}

  get size() {
    return this.recs.size;
  }

  private replace(img: HTMLImageElement) {
    const pic = pictureOf(img);
    const sources = pic ? Array.from(pic.querySelectorAll('source')) : [];
    this.recs.set(img, {
      src: img.getAttribute('src'),
      srcset: img.getAttribute('srcset'),
      sizes: img.getAttribute('sizes'),
      sources: sources.map((el) => ({ el, srcset: el.getAttribute('srcset'), src: el.getAttribute('src') })),
    });
    // <source> 가 플레이스홀더보다 우선하지 않게 한다.
    for (const el of sources) {
      el.removeAttribute('srcset');
      el.removeAttribute('src');
    }
    img.removeAttribute('srcset');
    img.removeAttribute('sizes');
    img.src = this.placeholder;
  }

  private restore(img: HTMLImageElement, o: Original) {
    for (const x of o.sources) {
      setAttr(x.el, 'srcset', x.srcset);
      setAttr(x.el, 'src', x.src);
    }
    setAttr(img, 'srcset', o.srcset);
    setAttr(img, 'sizes', o.sizes);
    setAttr(img, 'src', o.src);
  }

  /** 루트 아래(및 루트 자신)의 img 를 검사해 대체한다. */
  process(root: Node, s: Settings): number {
    if (!s.enabled) return 0;
    let count = 0;
    const imgs: HTMLImageElement[] = [];
    if (root instanceof HTMLImageElement) imgs.push(root);
    if (root instanceof Element || root instanceof Document) root.querySelectorAll('img').forEach((i) => imgs.push(i));
    for (const img of imgs) {
      if (this.recs.has(img) || img.getAttribute('src') === this.placeholder) continue;
      if (!shouldReplace(img, s)) continue;
      const source = JSON.stringify(imageSignals(img));
      this.replace(img);
      if (this.creditedSources.get(img) !== source) {
        this.creditedSources.set(img, source);
        count++;
      }
    }
    return count;
  }

  /** 페이지가 대체된 이미지의 src 를 바꿨다면 기록을 버리고 새 값으로 다시 판별한다. */
  attributeChanged(img: HTMLImageElement, s: Settings) {
    if (this.recs.has(img) && img.getAttribute('src') !== this.placeholder) this.recs.delete(img);
    return this.process(img, s);
  }

  reconcile(s: Settings) {
    for (const [img, o] of this.recs) {
      if (shouldReplace(img, s, o)) continue;
      this.restore(img, o);
      this.recs.delete(img);
    }
  }

  restoreAll() {
    for (const [img, o] of this.recs) this.restore(img, o);
    this.recs.clear();
  }
}
