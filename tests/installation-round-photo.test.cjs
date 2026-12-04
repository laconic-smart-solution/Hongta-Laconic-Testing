const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
const start = source.indexOf("function _assignmentRoundSeq(");
const end = source.indexOf("\n}", source.indexOf("function _hasInstallPhotoForPayment(", start)) + 2;
const ctx = vm.createContext({
  _installRounds: p => p.installRounds,
  _fcSplitUrls: url => [url],
  _sitePhotoUrls: p => p.files.map(f => f.url),
  _installPhotoUrls: p => p.files.map(f => f.url),
});
vm.runInContext(source.slice(start, end), ctx);
test("second installation needs its own evidence, including with the same installer", () => {
  const job = { installRounds: [{seq: 2}], files: [
    { url: "first", tags: {site: true}, installRoundSeq: 1 },
    { url: "legacy", tags: {site: true} },
  ] };
  assert.equal(ctx._hasInstallPhotoForPayment(job, {}), true);
  for (const assignment of [{fromRound:true, roundSeq:2}, {forRound:2}]) {
    assert.equal(ctx._hasInstallPhotoForPayment(job, assignment), false);
  }
  job.files.push({url:"second", tags:{site:true}, installRoundSeq:2});
  assert.deepEqual(Array.from(ctx._assignmentPhotos(job, {forRound:2})), ["second"]);
});
