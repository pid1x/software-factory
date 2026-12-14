// Lists the paths local commits touch, with plain git in the checkout. Each
// commit is read on its own, so a change undone by a later commit still
// counts; renames are listed as both paths. A merge commit is read against
// each of its parents: without -m git lists nothing for one, and its tree
// would reach the push unseen.

import type { ChangedPathsRequest } from "../../core/ports.js";
import { readGit } from "./local-git.js";

const pathsOf = async (workdir: string, sha: string): Promise<string[]> => {
  const args = ["diff-tree", "-r", "-z", "-m", "--root", "--no-commit-id"];
  const stdout = await readGit(workdir, [
    ...args,
    "--name-only",
    "--no-renames",
    sha,
  ]);
  return stdout.split("\0").filter((path) => path !== "");
};

export const changedPaths = async ({
  workdir,
  commits,
}: ChangedPathsRequest): Promise<string[]> => {
  const perCommit = await Promise.all(
    commits.map((sha) => pathsOf(workdir, sha))
  );
  return [...new Set(perCommit.flat())];
};
