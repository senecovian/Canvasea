const MIGRATION = "moz-src:///browser/components/migration/MigrationUtils.sys.mjs";

export function openImport(win) {
  const { MigrationUtils } = ChromeUtils.importESModule(MIGRATION);
  MigrationUtils.showMigrationWizard(win, {});
}
