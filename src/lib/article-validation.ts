export function isValidCoverImageUrl(url: unknown): boolean {
  if (url === undefined || url === null) return true;
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (trimmed === "") return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return ["http:", "https:"].includes(parsed.protocol) && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

export function isGoogleDriveShareUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.hostname === "drive.google.com" && parsed.pathname.includes("/file/d/");
  } catch {
    return false;
  }
}
