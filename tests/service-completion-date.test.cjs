const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const source = require("node:fs").readFileSync(require.resolve("../app.js"), "utf8");
const context = vm.createContext({
  effectiveInstallDate: p => p.installDate,
  isoDate: value => value,
});
vm.runInContext(source.slice(source.indexOf("function _svcCompletionSuggestion("), source.indexOf("function _svcGateBlock(")), context);

test("service completion date uses attached photo uploads and flags photos uploaded early", () => {
  for (const orderType of ["SS", "SX", "SF"]) {
    for (const [date, expectedDate, early] of [
      ["2026-11-11", "2026-11-11", true],
      ["2026-11-13", "2026-11-13", false],
      ["2026-11-15", "2026-11-13", false],
    ]) {
      const job = { orderType, installDate: "2026-11-13", servicePhotos: ["attached"],
        servicePhotoUploads: [{ url: "attached", date }, { url: "removed", date: "2026-11-20" }] };
      assert.deepEqual({ ...context._svcCompletionSuggestion(job) }, { date: expectedDate, early });
      assert.equal(context._svcCompletionSuggestion({ ...job, installDate: "" }).date, date);
      assert.equal(context._svcCompletionSuggestion({ ...job, servicePhotos: [] }).date, "");
    }
  }
});
