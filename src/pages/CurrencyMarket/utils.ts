export function isDivineOrb(item: string): boolean {
  const normalized = item.trim().toLowerCase();
  return normalized === "divine" || item === "神聖石";
}
