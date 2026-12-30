import { rebrand } from "../core/brand.mjs";

const { NetUtil } = ChromeUtils.importESModule("resource://gre/modules/NetUtil.sys.mjs");

const FILES = {
  "branding/brand.ftl": "resource://app/localization/en-US/branding/brand.ftl",
  "toolkit/branding/brandings.ftl": "resource://gre/localization/en-US/toolkit/branding/brandings.ftl",
  "browser/aboutDialog.ftl": "resource://app/localization/en-US/browser/aboutDialog.ftl",
};
const ROOT = "resource://canvasfox-brand/";

const read = uri => {
  const stream = NetUtil.newChannel({ uri, loadUsingSystemPrincipal: true }).open();
  return NetUtil.readInputStreamToString(stream, stream.available(), { charset: "utf-8" });
};

export function brand(manifest) {
  Components.manager.QueryInterface(Ci.nsIComponentRegistrar).autoRegister(manifest);
  Services.prefs.getDefaultBranch(null).setBoolPref("browser.newtabpage.activity-stream.asrouter.useRemoteL10n", false);
  const files = Object.entries(FILES).map(([path, url]) => ({ path: `${ROOT}en-US/${path}`, source: rebrand(read(url)) }));
  L10nRegistry.getInstance().registerSources([L10nFileSource.createMock("canvasfox-brand", "app", ["en-US"], `${ROOT}{locale}/`, files)]);
}
