import { describe, expect, it } from "vitest";
import { parseRepository } from "./repositoryValidation";
describe("repository URL normalization", () => {
  it.each([
    "owner/repo",
    "github.com/owner/repo",
    "https://github.com/owner/repo",
    " https://github.com/owner/repo.git/ ",
  ])("accepts %s", (value) =>
    expect(parseRepository(value)).toBe("https://github.com/owner/repo"),
  );
  it.each([
    "",
    "owner",
    "https://evil.com/owner/repo",
    "https://github.com.evil.com/owner/repo",
    "https://user:pass@github.com/owner/repo",
    "javascript:alert(1)",
    "https://github.com/owner/repo/tree/main",
    "https://github.com/owner/repo?q=x",
    "https://github.com/owner/repo#readme",
    "https://github.com:444/owner/repo",
    "a--b/repo",
    "owner/..",
    "owner/a%20b",
    "http://github.com/owner/repo",
  ])("rejects %s", (value) => expect(parseRepository(value)).toBeNull());
});
