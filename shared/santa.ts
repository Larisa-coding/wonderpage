export type SantaPair = { giver: string; receiver: string };

export function derange<T>(items: T[], random: () => number = Math.random): T[] {
  const count = items.length;
  if (count < 2) return [];
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const order = items.map((_, index) => index);
    for (let index = count - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1));
      const current = order[index] ?? index;
      order[index] = order[swap] ?? swap;
      order[swap] = current;
    }
    if (order.every((value, index) => value !== index)) return order.map((index) => items[index] as T);
  }
  return items.map((_, index) => items[(index + 1) % count] as T);
}

export function drawNames(names: string[]): { pairs: SantaPair[] } | { error: string } {
  const clean = names.map((name) => name.trim()).filter(Boolean);
  if (clean.length < 2) return { error: "Нужны хотя бы два участника." };
  const keys = clean.map((name) => name.toLocaleLowerCase("ru"));
  if (new Set(keys).size !== clean.length) return { error: "Имена должны отличаться." };
  const receivers = derange(clean);
  return { pairs: clean.map((giver, index) => ({ giver, receiver: receivers[index] ?? giver })) };
}
