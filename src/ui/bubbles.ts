// Speech bubbles over the map (DOM, so text stays crisp at any scale; see DECISIONS D6).
// Lifetimes use real time: this is presentation only.
export interface BubbleAnchor {
  readonly x: number;
  readonly y: number;
  readonly visible: boolean;
}

export class Bubbles {
  private readonly live = new Map<string, { el: HTMLElement; until: number }>();

  constructor(
    private readonly layer: HTMLElement,
    private readonly cols: number,
    private readonly rows: number,
  ) {}

  say(actorId: string, text: string, now: number, ms = 2200): void {
    this.live.get(actorId)?.el.remove();
    const el = document.createElement("div");
    el.className = "bubble";
    el.textContent = text;
    this.layer.append(el);
    this.live.set(actorId, { el, until: now + ms });
  }

  /** Moves bubbles with their actors and removes expired ones. Call every frame. */
  update(now: number, anchor: (actorId: string) => BubbleAnchor): void {
    for (const [id, bubble] of this.live) {
      const at = anchor(id);
      if (now > bubble.until || !at.visible) {
        bubble.el.remove();
        this.live.delete(id);
        continue;
      }
      // Measured placement: centered above the actor, but clamped so the whole bubble stays inside
      // the map (the tail keeps pointing at the actor); flipped below near the top edge.
      const W = this.layer.clientWidth;
      const H = this.layer.clientHeight;
      const tile = W / this.cols;
      const w = bubble.el.offsetWidth;
      const h = bubble.el.offsetHeight;
      const anchorX = (at.x + 0.5) * tile;
      const gap = 4;
      const left = Math.min(Math.max(anchorX - w / 2, 2), Math.max(2, W - w - 2));
      const below = at.y * (H / this.rows) - h - gap < 2;
      bubble.el.classList.toggle("below", below);
      bubble.el.style.left = `${left}px`;
      bubble.el.style.top = `${below ? (at.y + 1) * (H / this.rows) + gap : at.y * (H / this.rows) - h - gap}px`;
      bubble.el.style.setProperty("--tail", `${Math.min(Math.max(anchorX - left, 8), w - 8)}px`);
    }
  }

  clear(): void {
    for (const bubble of this.live.values()) bubble.el.remove();
    this.live.clear();
  }
}
