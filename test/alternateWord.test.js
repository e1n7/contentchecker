import test from "node:test";
import assert from "node:assert/strict";
import { alternateWord } from "../lib/alternateWord.js";

test("changes only one character and uses the final vowel when available", () => {
  assert.equal(alternateWord("nigga"), "niggà");
  assert.equal(alternateWord("niggas"), "niggàs");
  assert.equal(alternateWord("asf"), "àsf");
});

test("preserves uppercase and uses a consonant fallback", () => {
  assert.equal(alternateWord("NIGGA"), "NIGGÀ");
  assert.equal(alternateWord("rhythm"), "rhýthm");
});

test("returns an unchanged value when no supported character is present", () => {
  assert.equal(alternateWord("123"), "123");
  assert.equal(alternateWord(""), "");
});
