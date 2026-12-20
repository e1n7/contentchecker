const RESPECTFUL_ALTERNATIVES = new Map([
  ["nigga", "friend"],
  ["niggas", "friends"],
  ["nigger", "person"],
  ["niggers", "people"],
]);

export function getRespectfulAlternative(word) {
  if (typeof word !== "string") return "rephrase respectfully";

  const normalized = word.trim().normalize("NFKC").toLocaleLowerCase("en-US");
  return RESPECTFUL_ALTERNATIVES.get(normalized)
    ?? "a respectful, context-appropriate term";
}
