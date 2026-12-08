# Installation

ThunderTS needs **Node.js 22 or later**, **git** and **pnpm**. The installers enable pnpm through corepack when it is missing.

## With pnpm create

```bash
pnpm create thunder-ts my-app
cd my-app
pnpm dev
```

> **Note:** The `create-thunder-ts` package is built and tested but not published to npm yet. Until it is, use the installer script below.

The command copies the template, installs dependencies, builds the framework, creates the database, and makes the first git commit.

The default template is a clicker: each click on the home page calls the API, and the page counts the requests and shows their response times. Add `--blank` for the same setup with an empty page and a single `GET /api/health` endpoint. Both come with `pages/home.tsx`, `routes.ts`, `global.css`, `api/endpoints.ts` and `api/middleware.ts`.

| Option | Effect |
| --- | --- |
| `--blank` | Use the blank template |
| `--no-install` | Copy the files only |
| `--no-git` | Do not create a git repository |
| `-y`, `--yes` | Use defaults, ask nothing |

## With the installer script

The repository is private, so sign in to GitHub first with `gh auth login`.

```bash
gh api repos/ravexcode/thunder-ts/contents/scripts/install.sh \
  -H "Accept: application/vnd.github.raw" | bash -s -- my-app --fresh
```

`--fresh` starts a new git history, so the clone becomes your own project. Add `--check` to run typecheck, lint and tests at the end.

On Windows, use PowerShell:

```powershell
./install.ps1 -Target my-app -Fresh
```

## From a checkout

```bash
git clone https://github.com/ravexcode/thunder-ts.git
cd thunder-ts
pnpm bootstrap
```

## Run it

```bash
pnpm dev
```

| URL | What runs there |
| --- | --- |
| http://localhost:3000 | The web app |
| http://localhost:3001 | The API |
| http://localhost:3002 | These docs |

In development, Vite proxies `/api` from port 3000 to the API, so the frontend calls relative URLs.
