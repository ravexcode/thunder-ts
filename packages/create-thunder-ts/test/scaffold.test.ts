import { afterEach, describe, expect, it } from "@jest/globals";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { isEmptyDir, scaffold, toPackageName } from "../src/scaffold.js";

const tmp: string[] = [];
function tempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "create-thunder-"));
  tmp.push(dir);
  return dir;
}
afterEach(() => {
  for (const dir of tmp.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

function fakeTemplate(): string {
  const dir = tempDir();
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "thunderts", version: "9.9.9" }));
  fs.writeFileSync(path.join(dir, "_gitignore"), "node_modules/\n");
  fs.mkdirSync(path.join(dir, "apps/api"), { recursive: true });
  fs.writeFileSync(path.join(dir, "apps/api/.env.example"), 'DATABASE_URL="file:./dev.db"\n');
  return dir;
}

describe("toPackageName", () => {
  it.each([
    ["My App", "my-app"],
    ["./projects/Cool_App", "cool_app"],
    ["__hidden", "hidden"],
    ["Ünïcode!!", "n-code"],
    ["", "thunder-app"],
  ])("%s gives %s", (input, expected) => {
    expect(toPackageName(input)).toBe(expected);
  });
});

describe("scaffold", () => {
  it("copies the template, restores .gitignore and names the project", () => {
    const target = path.join(tempDir(), "my-app");
    scaffold({ templateDir: fakeTemplate(), targetDir: target, name: "my-app" });

    expect(fs.existsSync(path.join(target, ".gitignore"))).toBe(true);
    expect(fs.existsSync(path.join(target, "_gitignore"))).toBe(false);
    expect(JSON.parse(fs.readFileSync(path.join(target, "package.json"), "utf8"))).toEqual({
      name: "my-app",
      version: "0.1.0",
    });
    expect(fs.readFileSync(path.join(target, "apps/api/.env"), "utf8")).toContain("DATABASE_URL");
  });

  it("fails clearly when the template is missing", () => {
    expect(() => scaffold({ templateDir: "/nope", targetDir: tempDir(), name: "x" })).toThrow(/Template not found/);
  });
});

describe("isEmptyDir", () => {
  it("treats missing and .git-only directories as empty", () => {
    const dir = tempDir();
    expect(isEmptyDir(path.join(dir, "missing"))).toBe(true);
    fs.mkdirSync(path.join(dir, ".git"));
    expect(isEmptyDir(dir)).toBe(true);
    fs.writeFileSync(path.join(dir, "file.txt"), "");
    expect(isEmptyDir(dir)).toBe(false);
  });
});
