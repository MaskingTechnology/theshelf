---
name: fix-findings
description: Resolve the findings in a concern's `packages/<concern>/REVIEW_RESULTS.md`, each in a sub agent with a clean context, one at a time in the current checkout. Use when asked to fix, resolve or work through review results or findings (for example "fix the findings of authentication", "fix BUG-04 and BUG-05 in authentication"). To create the report, use review-package instead.
---

# Fixing review findings

Work through the report that the [review-package](../review-package/SKILL.md) skill wrote. You coordinate: you settle decisions with the user, start one sub agent per finding, check its work and commit it. The sub agents do the fixing, so that no finding is influenced by the previous one.

## Ground rules

- **One finding, one new sub agent.** Never fix a finding yourself, combine findings, or reuse an agent for the next one.
- **One at a time.** Wait until a finding is checked and committed before starting the next. The agents share the same files and the same report.
- **In the current checkout.** Never create a git worktree, branch or separate session: no worktree isolation for the agents, no `git worktree`. If agents can only run in a worktree, stop and tell the user.
- **Clean context.** Start a new agent, not a fork that inherits this conversation. Give it the prompt from step 3 and nothing about other findings.
- **The report is temporary.** Git ignores it. Never commit it, and never refer to it or its finding IDs from code, tests, documentation or commit messages.
- **No pushing or GitHub.** The user handles branches, pushing, issues and pull requests.

## 1. Prepare

1. Find the report. If the request does not name the concern and there are several reports, ask which one.
2. Check `git branch --show-current`. On `main`, stop and ask the user to switch to a branch. Take the issue number for the commit messages from the branch name (`<issue-number>-<description>`).
3. Check that `git status --porcelain` shows nothing. Otherwise stop and ask the user. Do not stash or discard changes.
4. Select the open findings: those the user named, or else all that are not ticked. Use the order of the summary, but put a finding after the ones it **Depends on**. If a named finding depends on an open one that was not named, ask whether to include it.

## 2. Settle the decisions

Do this before starting any agent, since agents cannot ask the user.

1. For each selected **Needs decision** finding without a **Decision**, give the user the problem in one or two sentences, the options and the recommendation from the report. Present related findings together, such as those where one option also solves the other.
2. Record each answer in the finding, on a new line below **Suggested fix**:

   ```markdown
   **Decision:** <what the user chose, with any details they gave>
   ```

3. If the user decides not to fix a finding, tick it in both places with **Resolution** `won't fix: <reason>`.
4. Leave out findings that the user postpones, and those that depend on them.

Never choose for the user, not even the recommended option.

## 3. Fix each finding

### Start the agent

Start a new general-purpose sub agent with this prompt. Fill in the placeholders and add nothing else:

```text
Fix finding <ID> from packages/<concern>/REVIEW_RESULTS.md in this repository. Work in the current checkout: do not create a worktree or branch, and do not start other agents.

1. Read the root AGENTS.md, CODING_STANDARDS.md, packages/<concern>/AGENTS.md, and only finding <ID> in the report, plus the findings it refers to.
2. Check in the code that the problem still exists. Line numbers may have shifted since the review. If it no longer exists, change no code, and go to step 6 with Resolution "obsolete: <reason>".
3. For a bug or security problem in code, first write the test from "Done when" and see it fail.
4. Fix this finding only, and meet everything under "Done when". Follow the "Decision" line if there is one; it takes precedence over "Suggested fix". Do not fix other problems you notice; report them. Do not mention the report or finding IDs in code, tests or documentation.
5. Follow "Before finishing a change" in the root AGENTS.md.
6. Tick the finding, both under its heading and in the Status column of the summary, and describe the fix in one sentence under "Resolution". Change nothing else in the report.

Do not commit. If the fix needs a decision that the report does not settle, or you cannot meet "Done when", do not tick the finding. Stop and explain why.

Reply in at most ten lines: what you changed, the result of the checks, anything you could not verify, and other problems you noticed.
```

### Check the result

Do not rely on the agent's report alone:

1. Read `git status --porcelain` and the full diff, including new files. It must solve this finding, meet its **Done when**, follow its **Decision**, and contain nothing unrelated and no reference to the report or a finding ID. The report is ignored by git, so it is not in the diff.
2. Run `npm run build` from the root. Then run `npm run review -w <path>` for every package of the concern, and `npm run test -w <path>` for those with a `test` script. A change in the core can break a driver.
3. Check that the finding is ticked in both places and has a **Resolution**.

If something is wrong, send the same agent the concrete problem once and check again. If it is still wrong, or the agent stopped, leave the changes in place, stop, and tell the user what is wrong. Do not start the next finding on top of a failed one.

### Commit

Starting this skill is the user's permission to commit locally, unless they say otherwise. Make one commit per finding:

- Stage only the files of this finding, by name.
- Use the message `#<issue-number>: <what changed>`, for example `#110: skip undefined login parameters`. It has to make sense without the report.
- An obsolete finding changes only the report, so it has no commit.

If the user does not want commits, stop after each finding, so that they can review the changes before the next one.

## 4. Close the review

Do this only when every finding in the report is ticked, including those that were not part of this request. Otherwise go to step 5.

1. Follow [Closing the review](../review-package/SKILL.md#closing-the-review) to select the decisions that have to last. The agents may already have documented some of them with their fix.
2. Show the user the proposed text for `AGENTS.md`, and the decisions you left out. If nothing has to be added, say so and go to step 5.
3. After the user approves, update `AGENTS.md` and commit it separately, for example `#110: documented authentication decisions`. Leave the commit out if the user does not want commits.

Do not delete the report; that is up to the user.

## 5. Finish

Tell the user:

- which findings are fixed, obsolete or won't be fixed, with their commits;
- which are still open, and why, and that the review is closed once those are ticked too;
- what was not verified, such as a driver that never ran against the real service;
- other problems that the agents noticed. Do not add these to the report; a re-review with review-package does that.
