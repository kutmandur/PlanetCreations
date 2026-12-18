"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {contributorIds} = require("./searchIndexContributors");
test("compact contributors support historical data and stable deduplicated ordering", () => {
    assert.deepEqual(contributorIds({}), []);
    assert.deepEqual(contributorIds({contributorIds: "invalid"}), []);
    assert.deepEqual(contributorIds({contributorIds: ["b", null, "a", "b", "", 1]}), ["a", "b"]);
    assert.deepEqual(contributorIds({contributorIds: ["a", "b"]}), ["a", "b"]);
});
