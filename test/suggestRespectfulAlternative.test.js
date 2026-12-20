import test from "node:test";
import assert from "node:assert/strict";
import { getRespectfulAlternative } from "../lib/suggestRespectfulAlternative.js";

test("suggests neutral wording for a flagged slur instead of an altered spelling", () => {
  assert.equal(getRespectfulAlternative("nigga"), "friend");
  assert.equal(getRespectfulAlternative("niggas"), "friends");
});

test("normalizes compatibility characters and case before matching", () => {
  assert.equal(getRespectfulAlternative("NIGGA"), "friend");
});

test("uses a context-aware respectful fallback for other flagged terms", () => {
  assert.equal(getRespectfulAlternative("unknown flagged term"), "a respectful, context-appropriate term");
  assert.equal(getRespectfulAlternative(null), "rephrase respectfully");
});
