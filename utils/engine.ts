import { ImageReplacer } from './images';
import { Marker, ensureStyle, markFromEvent, throwSnowball } from './marks';
import type { State } from './settings';

export interface EngineOptions {
  /** 자동 제거의 대체 이미지 URL */
  placeholder: string;
  /** 눈덩이 GIF URL 들 */
  snowballs: readonly string[];
  /** 실제 차단 결과를 extension background로 전달한다. */
  onBlocked?: (kind: 'text' | 'image', count: number) => void;
}

/**
 * 페이지 하나의 상태를 설정에 맞춘다. 결과는 "그 설정으로 페이지를 새로 열었을 때"와 같고,
 * 바뀐 순서·횟수와 상관없이 마지막 설정에만 따른다(MAIN-5·7).
 * - 자동 제거 + ON: 키워드를 처음부터 눈으로 덮고, 이미지는 대체(MAIN-3·4)
 * - 수동 제거 + ON: 키워드 깜빡임 표시, 클릭하면 눈덩이(MAIN-7·8)
 * - OFF: 아무것도 바꾸지 않는다(대체·표시를 모두 원래대로 되돌린다)
 */
export class Engine {
  readonly images: ImageReplacer;
  readonly marker = new Marker();
  private observer: MutationObserver;
  private state: State | null = null;
  /** 지금 페이지에 있는 표시가 어떤 모드로 만든 것인지(null: 표시 없음) */
  private markedAs: State['mode'] | null = null;

  constructor(
    private opts: EngineOptions,
    private doc: Document = document,
  ) {
    this.images = new ImageReplacer(opts.placeholder);
    this.observer = new MutationObserver((records) => this.mutate(() => this.handle(records)));
  }

  private get auto() {
    return !!this.state?.enabled && this.state.mode === 'auto';
  }

  private get manual() {
    return !!this.state?.enabled && this.state.mode === 'manual';
  }

  /** DOM 을 바꾸는 작업을 감싼다. 쌓여 있던 페이지 변경을 먼저 처리하고, 이 확장이 만든 변경 기록은 버린다. */
  private mutate(fn: () => void) {
    const pending = this.observer.takeRecords();
    if (pending.length) this.handle(pending);
    fn();
    this.observer.takeRecords();
  }

  private processNode(n: Node) {
    if (!this.state) return;
    if (!this.state.enabled) return;
    const textCount = this.marker.process(n, this.state.categories, this.auto);
    if (this.auto && textCount) this.opts.onBlocked?.('text', textCount);
    if (this.auto) {
      const imageCount = this.images.process(n, this.state);
      if (imageCount) this.opts.onBlocked?.('image', imageCount);
    }
  }

  private handle(records: MutationRecord[]) {
    // 문서를 읽는 중에는 파서가 아직 텍스트를 채우는 노드가 있다. 다 읽은 뒤 한 번에 처리한다.
    if (!this.state || this.doc.readyState === 'loading') return;
    for (const r of records) {
      if (r.type === 'childList') r.addedNodes.forEach((n) => n.isConnected && this.processNode(n));
      else if (r.type === 'characterData') r.target.isConnected && this.processNode(r.target);
      else if (r.type === 'attributes' && this.auto) {
        const t = r.target;
        if (t instanceof HTMLImageElement) {
          const count = this.images.attributeChanged(t, this.state);
          if (count) this.opts.onBlocked?.('image', count);
        }
        else if (t instanceof Element) {
          const pic = t.closest('picture');
          if (pic) {
            const count = this.images.process(pic, this.state);
            if (count) this.opts.onBlocked?.('image', count);
          }
        }
      }
    }
  }

  /** 현재 설정에 맞게 페이지 전체를 맞춘다. */
  private render() {
    const s = this.state;
    if (!s) return;
    const want = s.enabled ? s.mode : null;
    // 모드가 바뀌면(자동 ↔ 수동) 눈 덮임·깜빡임을 모두 걷어 내고 새 모드로 다시 표시한다.
    if (want !== this.markedAs) this.marker.restoreAll();
    else this.marker.reconcile(s.categories);
    this.markedAs = want;
    if (this.auto) this.images.reconcile(s);
    else this.images.restoreAll();
    if (this.doc.readyState === 'loading') return;
    if (s.enabled) ensureStyle(this.doc);
    this.processNode(this.doc);
  }

  /** 설정을 바꾼다(처음 적용 포함). */
  update(state: State) {
    this.state = state;
    this.mutate(() => this.render());
  }

  private onClick = (e: MouseEvent) => {
    if (!this.manual) return;
    const mark = markFromEvent(e);
    if (!mark) return;
    // 링크 안의 키워드여도 이동하지 않고 눈덩이만 던진다.
    e.preventDefault();
    e.stopImmediatePropagation();
    this.mutate(() => {
      if (throwSnowball(mark, this.opts.snowballs)) this.opts.onBlocked?.('text', 1);
    });
  };

  start(state: State) {
    this.observer.observe(this.doc, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['src', 'srcset', 'alt', 'title'],
    });
    this.doc.addEventListener('click', this.onClick, true);
    if (this.doc.readyState === 'loading') {
      this.doc.addEventListener('DOMContentLoaded', () => this.mutate(() => this.render()), { once: true });
    }
    this.update(state);
  }

  stop() {
    this.observer.disconnect();
    this.doc.removeEventListener('click', this.onClick, true);
  }
}
