import safeRegex from "safe-regex2";

const REGEX_FLAGS = "giu";
const MAX_PATTERN_LENGTH = 256;
const MAX_REGEX_CACHE_ENTRIES = 5000;
const UNICODE_LEFT_BOUNDARY = "(?<![\\p{L}\\p{M}\\p{N}_])";
const UNICODE_RIGHT_BOUNDARY = "(?![\\p{L}\\p{M}\\p{N}_])";
const ASCII_LEFT_BOUNDARY = "(?<!\\w)";
const ASCII_RIGHT_BOUNDARY = "(?!\\w)";
const regexCache = new Map();
const requiredLiteralCache = new Map();

/**
 * Analyze text against regex patterns stored in the private ban_words table.
 * Stored word-boundary assertions are stripped to allow substring matching.
 */
export function analyzeText(text, bannedPatterns) {
  if (typeof text !== "string" || !text.trim()) {
    return { found: [], highlightedHTML: "", alternateText: null };
  }

  const found = [];
  const replacements = [];
  const seenPatterns = new Set();
  const prefilterText = normalizeForPrefilter(text);

  for (const rawPattern of bannedPatterns) {
    const pattern = typeof rawPattern === "string" ? rawPattern.trim() : "";
    if (!pattern || seenPatterns.has(pattern)) continue;
    seenPatterns.add(pattern);

    const requiredLiteral = getRequiredLiteral(pattern);
    if (requiredLiteral && !prefilterText.includes(requiredLiteral)) continue;

    const regex = getPatternRegex(pattern);
    if (!regex) continue;

    let count = 0;
    let firstMatch = "";
    regex.lastIndex = 0;

    try {
      let match;
      while ((match = regex.exec(text)) !== null) {
        if (match[0].length === 0) {
          regex.lastIndex = match.index + 1;
          continue;
        }

        count += 1;
        if (!firstMatch) firstMatch = match[0];
        replacements.push({ start: match.index, end: match.index + match[0].length });
      }
    } catch {
      // Malformed or runtime-incompatible patterns are ignored rather than
      // causing an otherwise valid analysis request to fail.
      continue;
    }

    if (count > 0) found.push({ word: firstMatch, count });
  }

  if (found.length === 0) {
    return { found, highlightedHTML: escapeHTML(text).replace(/\r?\n/g, "<br>"), alternateText: null };
  }

  const orderedReplacements = [...replacements].sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
  const alternateText = createAlternateText(text, orderedReplacements);
  const filtered = [];
  for (const replacement of orderedReplacements) {
    const overlap = filtered.findIndex((item) => replacement.start < item.end && replacement.end > item.start);
    if (overlap === -1) filtered.push(replacement);
    else if (replacement.end - replacement.start > filtered[overlap].end - filtered[overlap].start) {
      filtered[overlap] = replacement;
    }
  }

  let highlightedHTML = "";
  let cursor = 0;
  for (const replacement of filtered.sort((a, b) => a.start - b.start)) {
    highlightedHTML += escapeHTML(text.slice(cursor, replacement.start)).replace(/\r?\n/g, "<br>");
    highlightedHTML += `<mark class="highlight">${escapeHTML(text.slice(replacement.start, replacement.end)).replace(/\r?\n/g, "<br>")}</mark>`;
    cursor = replacement.end;
  }
  highlightedHTML += escapeHTML(text.slice(cursor)).replace(/\r?\n/g, "<br>");

  return { found, highlightedHTML, alternateText };
}

function getPatternRegex(pattern) {
  if (pattern.length > MAX_PATTERN_LENGTH) return null;
  if (regexCache.has(pattern)) return regexCache.get(pattern);

  const matchingPattern = stripWordBoundaryAssertions(pattern);
  let regex = null;
  try {
    if (safeRegex(matchingPattern)) regex = new RegExp(matchingPattern, REGEX_FLAGS);
  } catch {
    regex = null;
  }

  if (regexCache.size < MAX_REGEX_CACHE_ENTRIES) regexCache.set(pattern, regex);
  return regex;
}

function getRequiredLiteral(pattern) {
  if (requiredLiteralCache.has(pattern)) return requiredLiteralCache.get(pattern);

  const source = stripWordBoundaryAssertions(pattern);
  const literal = extractRequiredLiteral(source);
  if (requiredLiteralCache.size < MAX_REGEX_CACHE_ENTRIES) requiredLiteralCache.set(pattern, literal);
  return literal;
}

/** Remove word-boundary assertions without altering escaped text or character classes. */
function stripWordBoundaryAssertions(pattern) {
  let result = "";
  let inCharacterClass = false;

  for (let index = 0; index < pattern.length;) {
    if (!inCharacterClass && pattern.startsWith(UNICODE_LEFT_BOUNDARY, index)) {
      index += UNICODE_LEFT_BOUNDARY.length;
      continue;
    }
    if (!inCharacterClass && pattern.startsWith(UNICODE_RIGHT_BOUNDARY, index)) {
      index += UNICODE_RIGHT_BOUNDARY.length;
      continue;
    }
    if (!inCharacterClass && pattern.startsWith(ASCII_LEFT_BOUNDARY, index)) {
      index += ASCII_LEFT_BOUNDARY.length;
      continue;
    }
    if (!inCharacterClass && pattern.startsWith(ASCII_RIGHT_BOUNDARY, index)) {
      index += ASCII_RIGHT_BOUNDARY.length;
      continue;
    }

    const character = pattern[index];
    if (character === "\\") {
      const escaped = pattern[index + 1];
      if (!inCharacterClass && (escaped === "b" || escaped === "B")) {
        index += 2;
        continue;
      }
      if (escaped !== undefined) {
        result += pattern.slice(index, index + 2);
        index += 2;
      } else {
        result += character;
        index += 1;
      }
      continue;
    }

    if (!inCharacterClass && character === "[") inCharacterClass = true;
    else if (inCharacterClass && character === "]") inCharacterClass = false;
    result += character;
    index += 1;
  }

  return result;
}

function extractRequiredLiteral(source) {
  let best = "";
  let run = "";
  const flush = () => {
    if (run.length > best.length) best = run;
    run = "";
  };

  for (let index = 0; index < source.length;) {
    const character = source[index];

    if (character === "\\") {
      flush();
      index = skipRegexEscape(source, index);
      continue;
    }

    if (character === "[") {
      flush();
      index = skipCharacterClass(source, index);
      if (index < 0) return null;
      continue;
    }

    if (character === "(") {
      flush();
      if (source.startsWith("(?:", index)) {
        index += 3;
        continue;
      }
      if (source.startsWith("(?=", index) || source.startsWith("(?!", index)
        || source.startsWith("(?<=", index) || source.startsWith("(?<!", index)) {
        const end = findGroupEnd(source, index);
        if (end < 0) return null;
        index = end + 1;
        continue;
      }
      index += 1;
      continue;
    }

    if (character === ")") {
      flush();
      index += 1;
      continue;
    }

    // Alternatives and quantifiers can make a candidate literal optional.
    // In those cases, skip prefiltering and run the full checked regex.
    if (character === "|" || character === "*" || character === "+"
      || character === "?" || character === "{") return null;

    if (/[A-Za-z0-9]/.test(character)) {
      run += character.toLowerCase();
      index += 1;
      continue;
    }

    flush();
    index += 1;
  }

  flush();
  return best.length >= 3 ? best : null;
}

function skipRegexEscape(source, start) {
  const escaped = source[start + 1];
  if (!escaped) return source.length;

  if ((escaped === "p" || escaped === "P") && source[start + 2] === "{") {
    const end = source.indexOf("}", start + 3);
    return end < 0 ? source.length : end + 1;
  }
  if (escaped === "k" && source[start + 2] === "<") {
    const end = source.indexOf(">", start + 3);
    return end < 0 ? source.length : end + 1;
  }
  if (escaped === "u" && source[start + 2] === "{") {
    const end = source.indexOf("}", start + 3);
    return end < 0 ? source.length : end + 1;
  }
  if (escaped === "u") return Math.min(source.length, start + 6);
  if (escaped === "x") return Math.min(source.length, start + 4);
  if (escaped === "c") return Math.min(source.length, start + 3);
  if (/\d/.test(escaped)) {
    let end = start + 2;
    while (end < source.length && /\d/.test(source[end])) end += 1;
    return end;
  }
  return Math.min(source.length, start + 2);
}

function skipCharacterClass(source, start) {
  for (let index = start + 1; index < source.length;) {
    if (source[index] === "\\") {
      index = skipRegexEscape(source, index);
      continue;
    }
    if (source[index] === "]") return index + 1;
    index += 1;
  }
  return -1;
}

function findGroupEnd(source, start) {
  let depth = 0;
  for (let index = start; index < source.length;) {
    if (source[index] === "\\") {
      index = skipRegexEscape(source, index);
      continue;
    }
    if (source[index] === "[") {
      index = skipCharacterClass(source, index);
      if (index < 0) return -1;
      continue;
    }
    if (source[index] === "(") depth += 1;
    else if (source[index] === ")") {
      depth -= 1;
      if (depth === 0) return index;
    }
    index += 1;
  }
  return -1;
}

const ALTERNATE_CHARACTERS = {
  a: "à", b: "ƀ", c: "ç", d: "ď", e: "è", f: "ƒ", g: "ĝ", h: "ħ",
  i: "ì", j: "ĵ", k: "ķ", l: "ļ", m: "ṁ", n: "ñ", o: "ò", p: "þ",
  q: "ԛ", r: "ř", s: "ś", t: "ţ", u: "ù", v: "ṽ", w: "ŵ", x: "ẋ",
  y: "ý", z: "ž",
};

function createAlternateText(text, orderedReplacements) {
  const tokens = [];
  const tokenPattern = /[\p{L}\p{M}\p{N}_]+/gu;
  let tokenMatch;
  let replacementIndex = 0;

  while ((tokenMatch = tokenPattern.exec(text)) !== null) {
    const start = tokenMatch.index;
    const end = start + tokenMatch[0].length;
    while (replacementIndex < orderedReplacements.length && orderedReplacements[replacementIndex].end <= start) {
      replacementIndex += 1;
    }
    const replacement = orderedReplacements[replacementIndex];
    if (replacement && replacement.start < end && replacement.end > start) {
      tokens.push({ start, end, value: alternateOneCharacter(tokenMatch[0]) });
    }
  }

  if (tokens.length === 0 || tokens.every((token) => token.value === text.slice(token.start, token.end))) return null;

  let alternateText = "";
  let cursor = 0;
  for (const token of tokens) {
    alternateText += text.slice(cursor, token.start) + token.value;
    cursor = token.end;
  }
  return alternateText + text.slice(cursor);
}

function alternateOneCharacter(word) {
  const characters = Array.from(word);
  let index = -1;

  for (let position = characters.length - 1; position >= 0; position -= 1) {
    if (/[aeiouy]/iu.test(characters[position]) && ALTERNATE_CHARACTERS[characters[position].toLowerCase()]) {
      index = position;
      break;
    }
  }
  if (index === -1) {
    for (let position = characters.length - 1; position >= 0; position -= 1) {
      if (ALTERNATE_CHARACTERS[characters[position].toLowerCase()]) {
        index = position;
        break;
      }
    }
  }
  if (index === -1) return word;

  const original = characters[index];
  const alternate = ALTERNATE_CHARACTERS[original.toLowerCase()];
  characters[index] = original !== original.toLowerCase() ? alternate.toUpperCase() : alternate;
  return characters.join("");
}

function normalizeForPrefilter(text) {
  // ECMAScript /iu also folds long-s and Kelvin sign to ASCII s and k.
  return text.toLowerCase().replaceAll("\u017f", "s").replaceAll("\u212a", "k");
}

function escapeHTML(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
