const { Canvasfox } = ChromeUtils.importESModule("chrome://canvasfox/content/Canvasfox.sys.mjs");
const app = Canvasfox.get(window);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const waitFor = async (check, what, ms = 10000) => {
  const end = Date.now() + ms;
  for (;;) {
    const value = await check();
    if (value) {
      return value;
    }
    if (Date.now() > end) {
      throw new Error(`timed out: ${what}`);
    }
    await sleep(50);
  }
};
const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
const addPage = async (title, color, opener) => {
  const html = `<title>${title}</title><body style="margin:0;height:3000px;background:${color}"><h1>${title}</h1><script>onscroll=()=>document.title="y"+Math.round(scrollY)</script>`;
  const tab = gBrowser.addTab(`data:text/html,${encodeURIComponent(html)}`, {
    triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal(),
    ...(opener && { openerBrowser: opener.linkedBrowser }),
  });
  await waitFor(() => tab.label === title, title);
  return tab;
};
const panelOf = tab => document.getElementById(tab.linkedPanel);
const at = (el, x, y) => {
  const box = el.getBoundingClientRect();
  return [box.left + (x ?? box.width / 2), box.top + (y ?? box.height / 2)];
};
const mouse = (el, type, x, y, buttons = type === "mouseup" ? 0 : 1) =>
  window.synthesizeMouseEvent(type, ...at(el, x, y), { button: 0, buttons, clickCount: 1 }, { isDOMEventSynthesized: true });
const click = (el, x, y) => (mouse(el, "mousedown", x, y), mouse(el, "mouseup", x, y));
const wheel = (el, deltaY, ctrl) =>
  window.windowUtils.sendWheelEvent(...at(el), 0, deltaY, 0, 0, ctrl ? window.windowUtils.MODIFIER_CONTROL : 0, 0, Math.sign(deltaY), 0);
