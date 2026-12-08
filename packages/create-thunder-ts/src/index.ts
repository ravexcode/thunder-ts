#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { isEmptyDir, scaffold, toPackageName } from "./scaffold.js";

const gold = (s: string) => `\x1b[38;5;178m${s}\x1b[0m`;
const dim = (s: string) => `\x1b[2m${s}\x1b[0m`;
const red = (s: string) => `\x1b[31m${s}\x1b[0m`;
const step = (s: string) => console.log(`  ${gold("›")} ${s}`);

const HELP = `
${gold("⚡ create-thunder-ts")}

Usage:
  pnpm create thunder-ts [directory] [options]

Templates:
  default        A clicker: each click calls the API and shows the response time.
  --blank        The same project setup with an empty page and only GET /health.

Options:
  --no-install   Copy the files only. Skip pnpm install and database setup.
  --no-git       Do not create a git repository.
  -y, --yes      Use defaults, ask nothing.
  -h, --help     Show this help.
`;

function run(cmd: string, args: string[], cwd: string, quiet = true): boolean {
  const res = spawnSync(cmd, args, {
    cwd,
    stdio: quiet ? "ignore" : "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, PRISMA_HIDE_UPDATE_MESSAGE: "1" },
  });
  return res.status === 0;
}

function has(cmd: string): boolean {
  return run(cmd, ["--version"], process.cwd());
}

async function ask(question: string, fallback: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = (await rl.question(`  ${gold("?")} ${question} ${dim(`(${fallback})`)} `)).trim();
    return answer || fallback;
  } finally {
    rl.close();
  }
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      install: { type: "boolean", default: true },
      "no-install": { type: "boolean" },
      git: { type: "boolean", default: true },
      "no-git": { type: "boolean" },
      seed: { type: "boolean", default: true },
      "no-seed": { type: "boolean" },
      blank: { type: "boolean" },
      yes: { type: "boolean", short: "y" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(HELP);
    return;
  }
  const install = values.install && !values["no-install"];
  const git = values.git && !values["no-git"];
  const seed = values.seed && !values["no-seed"];
  const interactive = process.stdin.isTTY && !values.yes;

  console.log(`\n${gold("⚡ ThunderTS")} ${dim("Preact · Tailwind · Fastify · Prisma")}\n`);

  let dir = positionals[0];
  if (!dir) dir = interactive ? await ask("Project directory:", "thunder-app") : "thunder-app";

  const targetDir = path.resolve(dir);
  if (!isEmptyDir(targetDir)) {
    console.error(red(`✗ ${targetDir} is not empty. Pick another directory.`));
    process.exit(1);
  }
  let template = values.blank ? "blank" : "default";
  if (interactive && !values.blank) {
    const answer = (await ask("Template: default (clicker) or blank?", "default")).toLowerCase();
    template = answer.startsWith("b") ? "blank" : "default";
  }

  const name = toPackageName(dir);
  const templateDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../template", template);

  step(`Creating ${gold(name)} in ${targetDir} ${dim(`(${template} template)`)}`);
  scaffold({ templateDir, targetDir, name });

  if (install) {
    if (!has("pnpm")) {
      step("pnpm not found, enabling it with corepack");
      if (!run("corepack", ["enable", "pnpm"], targetDir) || !has("pnpm")) {
        console.error(red("✗ ThunderTS needs pnpm: https://pnpm.io/installation. Then run `pnpm install` in the project."));
        process.exit(1);
      }
    }
    const steps: [string, string[], string][] = [
      ["Installing dependencies", ["install"], "."],
      ["Building @thunderts/core", ["--filter", "@thunderts/core", "build"], "."],
      ["Generating the Prisma client", ["exec", "prisma", "generate"], "apps/api"],
      ["Creating the database", ["exec", "prisma", "migrate", "deploy"], "apps/api"],
    ];
    const hasSeed = fs.existsSync(path.join(targetDir, "apps/api/prisma/seed.ts"));
    if (seed && hasSeed) steps.push(["Seeding demo data", ["--filter", "@thunderts/api", "db:seed"], "."]);
    for (const [label, args, cwd] of steps) {
      step(label);
      const ok = run("pnpm", args, path.join(targetDir, cwd), label !== "Installing dependencies");
      if (!ok) {
        console.error(red(`✗ ${label} failed. Fix the error above, then run: pnpm ${args.join(" ")}`));
        process.exit(1);
      }
    }
  }

  if (git && has("git") && !isGitRepo(targetDir)) {
    step("Initialising git");
    run("git", ["init", "-q", "-b", "main"], targetDir);
    run("git", ["add", "-A"], targetDir);
    if (!run("git", ["commit", "-qm", "Initial commit from create-thunder-ts"], targetDir)) {
      console.log(dim("    (no commit: set git user.name and user.email, then commit)"));
    }
  }

  const rel = path.relative(process.cwd(), targetDir) || ".";
  console.log(`\n${gold("⚡ Ready.")}\n`);
  if (rel !== ".") console.log(`  cd ${rel}`);
  if (!install) console.log("  pnpm install && pnpm --filter @thunderts/core build && pnpm db:migrate");
  console.log(`  pnpm dev     ${dim("# web http://localhost:3000 · API http://localhost:3001")}\n`);
}

function isGitRepo(dir: string): boolean {
  return run("git", ["rev-parse", "--is-inside-work-tree"], dir);
}

main().catch((err: unknown) => {
  console.error(red(`✗ ${err instanceof Error ? err.message : String(err)}`));
  process.exit(1);
});
