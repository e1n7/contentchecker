const ALTERNATE_CHARACTERS = {
  a: "à", b: "ƀ", c: "ç", d: "ď", e: "è", f: "ƒ", g: "ĝ", h: "ħ",
  i: "ì", j: "ĵ", k: "ķ", l: "ļ", m: "ṁ", n: "ñ", o: "ò", p: "þ",
  q: "ԛ", r: "ř", s: "ś", t: "ţ", u: "ù", v: "ṽ", w: "ŵ", x: "ẋ",
  y: "ý", z: "ž",
};

export function alternateWord(word) {
  if (typeof word !== "string" || !word) return "";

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
