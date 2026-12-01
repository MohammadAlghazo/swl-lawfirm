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

export function generateArticleSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function isValidArticleSlug(slug: unknown): slug is string {
  return typeof slug === "string" && /^[\p{L}\p{N}_-]+$/u.test(slug.trim());
}
