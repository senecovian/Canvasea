const SAME = ["", "_self", "_top", "_parent"];
const TEXT_MAX = 20000;

export class CanvasfoxSourceChild extends JSWindowActorChild {
  handleEvent(event) {
    if (event.type === "copy" || event.type === "dragstart") {
      const text = this.contentWindow.getSelection()?.toString() ?? "";
      if (text.trim()) {
        this.sendAsyncMessage("Canvasfox:Source", { kind: "text", text: text.slice(0, TEXT_MAX) });
      }
      if (event.type === "copy") {
        return;
      }
    }
    if (event.type === "auxclick" && event.button !== 1) {
      return;
    }
    let link = event.composedTarget;
    while (link && !link.matches?.("a[href], area[href]")) {
      link = link.flattenedTreeParentNode;
    }
    if (!link) {
      return;
    }
    const text = (link.innerText?.trim() || link.getAttribute("aria-label") || link.title || link.querySelector("img[alt]")?.alt || "").slice(0, TEXT_MAX);
    if (event.type === "dragstart") {
      this.sendAsyncMessage("Canvasfox:Source", { kind: "drag", text, href: String(link.href?.baseVal ?? link.href) });
      return;
    }
    const target = link.getAttribute("target") || this.document.querySelector("base[target]")?.getAttribute("target") || "";
    const elsewhere = event.type === "contextmenu" || event.button === 1 || event.ctrlKey || event.metaKey || event.shiftKey || !SAME.includes(target);
    if (elsewhere) {
      this.sendAsyncMessage("Canvasfox:Source", { kind: "link", text });
    }
  }
}
