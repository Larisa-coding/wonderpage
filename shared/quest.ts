export function normalizeAnswer(value: string): string {
  return value.trim().toLocaleLowerCase("ru").replaceAll("ё", "е").replace(/\s+/g, "");
}

export function checkQuestAnswer(type: "choice" | "code" | "find", expected: string, input: string): boolean {
  if (type === "code") return normalizeAnswer(input) === normalizeAnswer(expected);
  return input === expected;
}
