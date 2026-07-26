const AVATAR_COLORS = [
  "#F5D949",
  "#F5A9C8",
  "#A9D9F5",
  "#0E7C66",
  "#1B4DFF",
  "#B5654A",
];

export function colorForUser(userId: string) {
  let hash = 0;
  for (const char of userId) {
    hash = (hash * 31 + char.charCodeAt(0)) % AVATAR_COLORS.length;
  }
  return AVATAR_COLORS[Math.abs(hash)];
}

export function initialsForUser(userId: string) {
  const cleaned = userId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return cleaned.slice(0, 2) || "U";
}
