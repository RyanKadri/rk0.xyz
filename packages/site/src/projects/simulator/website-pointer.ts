type WebsiteWindow = Window & typeof globalThis;

/** Plays the part of the operating system: turns the simulated mouse into events inside of the iframe */
export class WebsitePointer {
  private x = 0;
  private y = 0;
  private hovered: Element | null = null;
  private pressed: Element | null = null;

  constructor(private readonly iframe: HTMLIFrameElement) {}

  /** The page inside of the iframe, unless it has wandered off to a site we aren't allowed to touch */
  get website(): WebsiteWindow | null {
    return this.iframe.contentDocument ? (this.iframe.contentWindow as WebsiteWindow) : null;
  }

  /** Moves to a point in the iframe (in pixels). Returns whether there is something clickable there */
  moveTo(x: number, y: number): boolean {
    const website = this.website;
    if (!website) return false;
    // The very last pixel is outside of the page
    this.x = Math.min(x, website.innerWidth - 1);
    this.y = Math.min(y, website.innerHeight - 1);

    const target = website.document.elementFromPoint(this.x, this.y);
    if (target !== this.hovered) {
      if (this.hovered?.isConnected) this.send(this.hovered, "out", target);
      if (target) this.send(target, "over", this.hovered);
      this.hovered = target;
    }
    if (!target) return false;
    this.send(target, "move");
    return website.getComputedStyle(target).cursor === "pointer";
  }

  scrollBy(pixels: number) {
    this.website?.scrollBy({ top: pixels, behavior: "instant" });
  }

  press() {
    this.pressed = this.hovered;
    if (this.pressed) this.send(this.pressed, "down");
  }

  release() {
    const { pressed, hovered } = this;
    this.pressed = null;
    if (!hovered) return;
    this.send(hovered, "up");
    if (pressed === hovered) this.click(hovered);
  }

  private click(target: Element) {
    const website = this.website;
    if (!website) return;
    const link = target.closest<HTMLAnchorElement>("a[href]");
    if (link && link.origin !== window.location.origin) {
      // Most other sites refuse to load in an iframe (and we couldn't click on them if they did)
      window.open(link.href, "_blank", "noopener");
      return;
    }
    target.dispatchEvent(new website.MouseEvent("click", { ...this.eventInit(website), detail: 1 }));
  }

  private send(target: Element, action: "over" | "out" | "move" | "down" | "up", relatedTarget?: Element | null) {
    const website = this.website;
    if (!website) return;
    const init = { ...this.eventInit(website), relatedTarget, buttons: this.pressed ? 1 : 0 };
    target.dispatchEvent(
      new website.PointerEvent(`pointer${action}`, { ...init, pointerId: 1, pointerType: "mouse", isPrimary: true }),
    );
    target.dispatchEvent(new website.MouseEvent(`mouse${action}`, init));
  }

  private eventInit(website: WebsiteWindow): MouseEventInit {
    return { bubbles: true, cancelable: true, composed: true, view: website, clientX: this.x, clientY: this.y };
  }
}
