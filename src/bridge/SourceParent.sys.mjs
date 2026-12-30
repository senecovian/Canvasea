export class CanvasfoxSourceParent extends JSWindowActorParent {
  receiveMessage({ data }) {
    const top = this.browsingContext.top;
    const browser = top.embedderElement;
    const page = top.currentWindowGlobal;
    if (!browser || !page) {
      return;
    }
    const { CustomEvent } = browser.ownerDocument.defaultView;
    browser.dispatchEvent(new CustomEvent("canvasfox:source", { bubbles: true, detail: { ...data, url: page.documentURI.spec, title: page.documentTitle } }));
  }
}
