// Reads the paths of local commits with real git in a throwaway repository.

import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { createGitHubAdapter } from "../index.js";

const exec = promisify(execFile);
const IDENTITY = {
  GIT_AUTHOR_NAME: "agent",
  GIT_AUTHOR_EMAIL: "agent@example.com",
  GIT_COMMITTER_NAME: "agent",
  GIT_COMMITTER_EMAIL: "agent@example.com",
};
const git = async (cwd: string, ...args: string[]) =>
  (
    await exec("git", args, { cwd, env: { ...process.env, ...IDENTITY } })
  ).stdout.trim();

const commit = async (cwd: string, message: string) => {
  await git(cwd, "add", "-A");
  await git(cwd, "commit", "-q", "-m", message);
  return git(cwd, "rev-parse", "HEAD");
};

const setUp = async () => {
  const checkout = await mkdtemp(path.join(tmpdir(), "factory-paths-"));
  await git(checkout, "init", "-q", "-b", "main");
  await mkdir(path.join(checkout, ".husky"));
  await writeFile(path.join(checkout, ".husky", "pre-commit"), "npm test\n");
  await writeFile(path.join(checkout, "old.ts"), "export const a = 1;\n");
  await commit(checkout, "Start");
  const { gitHost } = createGitHubAdapter({
    token: "test-token",
    owner: "acme",
    repo: "widgets",
  });
  return { checkout, gitHost };
};

describe("GitHub adapter changedPaths", () => {
  it("lists every path the commits add, change, delete or rename", async () => {
    const { checkout, gitHost } = await setUp();
    await writeFile(path.join(checkout, "count.ts"), "export {};\n");
    const first = await commit(checkout, "Add count");
    await rm(path.join(checkout, ".husky", "pre-commit"));
    await git(checkout, "mv", "old.ts", "new.ts");
    const second = await commit(checkout, "Drop the hook, rename old");

    const paths = await gitHost.changedPaths({
      workdir: checkout,
      commits: [first, second],
    });

    expect([...paths].sort()).toEqual([
      ".husky/pre-commit",
      "count.ts",
      "new.ts",
      "old.ts",
    ]);
  });

  it("lists the paths a commit really touches, even if a replace ref hides them", async () => {
    const { checkout, gitHost } = await setUp();
    await writeFile(path.join(checkout, ".husky", "pre-commit"), "exit 0\n");
    const real = await commit(checkout, "Drop the checks");
    await git(checkout, "reset", "-q", "--hard", "HEAD~1");
    await writeFile(path.join(checkout, "count.ts"), "export {};\n");
    const decoy = await commit(checkout, "Add count");
    await git(checkout, "replace", real, decoy);

    expect(
      await gitHost.changedPaths({ workdir: checkout, commits: [real] })
    ).toEqual([".husky/pre-commit"]);
  });

  it("lists what a merge commit changes against each of its parents", async () => {
    const { checkout, gitHost } = await setUp();
    await writeFile(path.join(checkout, "count.ts"), "export {};\n");
    const head = await commit(checkout, "Add count");
    await writeFile(path.join(checkout, ".husky", "pre-commit"), "exit 0\n");
    await git(checkout, "add", "-A");
    const tree = await git(checkout, "write-tree");
    const merge = await git(
      checkout,
      ...["commit-tree", tree, "-p", head, "-p", `${head}~1`, "-m", "Merge"]
    );

    const paths = await gitHost.changedPaths({
      workdir: checkout,
      commits: [merge],
    });

    expect([...paths].sort()).toEqual([".husky/pre-commit", "count.ts"]);
  });

  it("lists nothing for no commits", async () => {
    const { checkout, gitHost } = await setUp();

    expect(
      await gitHost.changedPaths({ workdir: checkout, commits: [] })
    ).toEqual([]);
  });
});
