export function parseRepository(input: string): string | null {
  const raw = input.trim();
  if (!raw || raw.length > 300) return null;
  const candidate = /^https?:\/\//i.test(raw)
    ? raw
    : `https://${/^github\.com\//i.test(raw) ? raw : `github.com/${raw}`}`;
  try {
    const url = new URL(candidate);
    if (
      url.protocol !== "https:" ||
      url.hostname.toLowerCase() !== "github.com" ||
      url.port ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      return null;
    const parts = url.pathname.replace(/\/$/, "").split("/").filter(Boolean);
    if (parts.length !== 2) return null;
    const [owner, original] = parts;
    const repo = original.replace(/\.git$/, "");
    if (
      !/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(owner) ||
      owner.includes("--") ||
      !/^[a-z\d_.-]{1,100}$/i.test(repo) ||
      repo === "." ||
      repo === ".."
    )
      return null;
    return `https://github.com/${owner}/${repo}`;
  } catch {
    return null;
  }
}
