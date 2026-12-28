// Screenshot tests (`npm run screenshots`): pictures of the app before this branch and of the working
// folder, taken by the same browsers on the same machine and compared pixel for pixel. No picture
// is kept in git. Arguments go on to Playwright, for example to run one screen:
// `npm run screenshots -- s1-lessons`.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
} from "node:fs";
import { release, tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, webkit } from "@playwright/test";

const frontend = join(import.meta.dirname, "..");
const tests = join(frontend, "screenshots");
const pictures = join(tests, "pictures"); // git-ignored

if (![chromium, webkit].every((browser) => existsSync(browser.executablePath()))) {
  console.error("The browsers for the screenshots are not installed. Run: npx playwright install chromium webkit");
  process.exit(1);
}

// The script decides when to stop: an interrupted run must still remove the worktree.
let interrupted = false;
let running;
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    interrupted = true;
    running?.kill(signal);
  });

const git = (...args) => execFileSync("git", args, { cwd: frontend, encoding: "utf8" }).trim();

async function run(command, args, options) {
  if (interrupted) throw new Error("Stopped.");
  running = spawn(command, args, { stdio: "inherit", ...options });
  const code = await new Promise((resolve, reject) => {
    running.on("error", reject);
    running.on("close", (status) => resolve(status ?? 1));
  });
  if (interrupted) throw new Error("Stopped.");
  return code;
}

// One Playwright run: `app` is the frontend folder that Vite serves, `set` the folder of pictures.
const playwright = (app, set, args) =>
  run("npx", ["--no-install", "playwright", "test", "-c", "screenshots/playwright.config.ts", ...args], {
    cwd: frontend,
    env: { ...process.env, SCREENSHOTS_APP: app, SCREENSHOTS_SET: set },
  });

// A change to the tests makes new "before" pictures, so both sides always take the same ones. So does
// another browser or system version, because it can draw the same page differently.
function testsHash() {
  const hash = createHash("sha256");
  hash.update([chromium.executablePath(), webkit.executablePath(), release()].join("\0"));
  for (const name of readdirSync(tests, { recursive: true }).sort()) {
    const file = join(tests, name);
    if (name.startsWith("pictures") || name.endsWith(".DS_Store") || statSync(file).isDirectory()) continue;
    hash.update(`${name}\0`).update(readFileSync(file));
  }
  return hash.digest("hex").slice(0, 8);
}

// The app as it was where this branch left main, in a temporary worktree outside the project, with
// its own packages and this branch's screenshot tests.
async function takeBefore(commit, set) {
  console.log(`Taking the "before" pictures of the app at ${commit.slice(0, 7)}.`);
  const temporary = realpathSync(mkdtempSync(join(tmpdir(), "notebee-before-")));
  const tree = join(temporary, "tree");
  const partial = `${set}.partial`; // an unfinished set must never be used
  try {
    git("worktree", "add", "--quiet", "--detach", tree, commit);
    const app = join(tree, "frontend");
    if ((await run("npm", ["ci", "--no-audit", "--no-fund"], { cwd: app })) !== 0)
      throw new Error('Could not install the packages of the "before" app.');
    cpSync(tests, join(app, "screenshots"), { recursive: true, filter: (from) => from !== pictures });
    // Only the latest set is kept: older ones can always be taken again.
    rmSync(pictures, { recursive: true, force: true });
    mkdirSync(pictures);
    if ((await playwright(app, partial, ["--update-snapshots=all", "--reporter=line"])) !== 0)
      throw new Error('Could not take every "before" picture: see the failures above.');
    renameSync(join(pictures, partial), join(pictures, set));
  } finally {
    if (existsSync(tree)) git("worktree", "remove", "--force", tree);
    rmSync(temporary, { recursive: true, force: true });
  }
}

try {
  const commit = git("merge-base", "origin/main", "HEAD");
  const set = `${commit.slice(0, 12)}-${testsHash()}`;
  if (!existsSync(join(pictures, set))) await takeBefore(commit, set);
  console.log("Comparing the working folder with them.");
  // "none" comes last so that no argument can write the working folder's pictures over "before".
  process.exitCode = await playwright(frontend, set, [...process.argv.slice(2), "--update-snapshots=none"]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
