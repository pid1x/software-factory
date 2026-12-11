# Two-axis briefs

A sub-agent sees only its prompt, so paste its brief in full, with the diff command (`git diff origin/<base>...HEAD`) and the commit list (`git log origin/<base>..HEAD --oneline`). Inline, apply the same briefs yourself.

## Standards

Standards sources are whatever the repo documents about writing code: `docs/agents/review-conventions.md`, `CODING_STANDARDS.md`, `CONTRIBUTING.md`, and each `.github/instructions/*.instructions.md` applied to the changed files its `applyTo` glob matches. Hand the sub-agent their paths and the smell baseline.

**Smell baseline**, Fowler's code smells (_Refactoring_, ch. 3): Mysterious Name, Duplicated Code, Feature Envy, Data Clumps, Primitive Obsession, Repeated Switches, Shotgun Surgery, Divergent Change, Speculative Generality, Message Chains, Middle Man, Refused Bequest. Each is a labelled judgement call ("possible Feature Envy"), and a documented repo standard that endorses the pattern overrides it.

> Report, per file or hunk: (a) every place the diff breaks a documented standard, citing the file and the rule, marked hard or judgement call; (b) every baseline smell you spot, named, with the hunk quoted; (c) every promise a comment or docblock added in the diff makes about behaviour ("placeholders resolved", "never empty"), with the test that pins it or "unpinned". Report only what tooling leaves unenforced. Under 400 words.

## Spec

Hand the sub-agent the spec text itself, fetched, plus every ticket the spec or the PR body links as related or as the place a decision lives.

The PR body is the author's reading of the spec, not the spec. A behaviour change the body calls intended, accepted or "to be aware of" is judged against the ticket text like any other.

> Report: (a) requirements the spec asks for that are missing or partial; (b) behaviour the spec did not ask for (scope creep); (c) requirements that look implemented but where the implementation looks wrong; (d) behaviour the PR body declares intended that the spec or a linked ticket does not cover or contradicts, quoting both the body and the spec line. Quote the spec line for each finding. Under 400 words.
