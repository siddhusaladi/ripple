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
      // Near the map's edges a bubble would be clipped: flip it below the actor at the top row,
      // and shift it inward at the left and right edges.
      const below = at.y < 1.5;
      bubble.el.classList.toggle("below", below);
      bubble.el.classList.toggle("edge-left", at.x < 2);
      bubble.el.classList.toggle("edge-right", at.x > this.cols - 3);
      bubble.el.style.left = `${((at.x + 0.5) / this.cols) * 100}%`;
      bubble.el.style.top = `${((below ? at.y + 1 : at.y) / this.rows) * 100}%`;
    }
  }

  clear(): void {
    for (const bubble of this.live.values()) bubble.el.remove();
    this.live.clear();
  }
}
