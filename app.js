"use strict";

/* GitSOS — Git emergency rescue. 100% local, no network calls. */

const CATEGORIES = [
  { id: "commits", label: "🧯 Commits" },
  { id: "branches", label: "🌿 Branches" },
  { id: "merge", label: "💥 Merge & rebase" },
  { id: "remote", label: "📡 Push & pull" },
  { id: "lost", label: "🕵️ Lost work" },
  { id: "secrets", label: "🔐 Secrets & files" },
];

const SAFETY = {
  title: "Safety first: make a backup branch",
  body: "Before touching anything, pin the current state to a branch you can always return to. This one command makes almost every rescue reversible.",
  cmd: "git branch backup-before-rescue",
};

const PLANS = [
  {
    id: "wrong-branch-commit",
    category: "commits",
    title: "I committed to the wrong branch",
    summary: "Your commit landed on the wrong branch and hasn't been pushed yet. We'll move it to the right branch and reset the wrong one.",
    time: "2 min",
    keywords: "wrong branch commit move cherry-pick main feature oops",
    steps: [
      SAFETY,
      { title: "Switch to the branch where the commit belongs", body: "Create it if it doesn't exist yet with git switch -c {other}.", cmd: "git switch {other}" },
      { title: "Bring the commit over", body: "Cherry-pick copies the commit onto this branch.", cmd: "git cherry-pick {hash}" },
      { title: "Remove it from the wrong branch", body: "Go back and drop the last commit. Only do this if it was never pushed.", cmd: "git switch {branch}\ngit reset --hard HEAD~1", warning: "reset --hard deletes uncommitted changes on {branch}. Make sure git status is clean first.", danger: true },
      { title: "Verify", body: "The commit should now exist only on {other}.", cmd: "git log --oneline -3 {other}\ngit log --oneline -3 {branch}" },
    ],
    escape: "If anything looks wrong, your original state is safe on backup-before-rescue: git switch backup-before-rescue.",
  },
  {
    id: "undo-last-commit",
    category: "commits",
    title: "Undo my last commit but keep the changes",
    summary: "The commit was a mistake, the work wasn't. Un-commit it and keep everything in your working tree.",
    time: "1 min",
    keywords: "undo commit uncommit soft reset keep changes",
    steps: [
      SAFETY,
      { title: "Soft-reset one commit", body: "HEAD moves back one commit; all changes stay staged, ready to re-commit correctly.", cmd: "git reset --soft HEAD~1" },
      { title: "Verify", body: "Your changes should be listed as staged.", cmd: "git status" },
    ],
    escape: "Changed your mind? The commit still exists: find it with git reflog and git reset --hard <hash>.",
  },
  {
    id: "amend-commit",
    category: "commits",
    title: "Fix my last commit message / add a forgotten file",
    summary: "Amend the most recent commit instead of making a messy follow-up commit.",
    time: "1 min",
    keywords: "amend message typo forgotten file last commit",
    steps: [
      SAFETY,
      { title: "Stage the forgotten file (if any)", body: "Skip this if you only want to fix the message.", cmd: "git add {file}" },
      { title: "Amend the commit", body: "Opens your editor to fix the message; staged changes get folded in.", cmd: "git commit --amend" },
      { title: "Verify", body: "Check the new commit looks right.", cmd: "git log -1 --stat" },
    ],
    escape: "Already pushed? Amending rewrites history — you'll need git push --force-with-lease, and anyone who pulled the old commit will have a divergent history. Coordinate first.",
  },
  {
    id: "deleted-branch",
    category: "branches",
    title: "I deleted a branch I still need",
    summary: "Deleted branches aren't gone until Git garbage-collects them. The reflog remembers where the branch pointed.",
    time: "3 min",
    keywords: "deleted branch recover restore reflog lost branch -D",
    steps: [
      SAFETY,
      { title: "Find where the branch last pointed", body: "Search the reflog for the branch name, or scan recent HEAD movements.", cmd: "git reflog --all | head -30" },
      { title: "Recreate the branch at that commit", body: "Replace {hash} with the hash from the reflog line where your branch last was.", cmd: "git branch {other} {hash}" },
      { title: "Verify", body: "Switch to it and check the history is intact.", cmd: "git switch {other}\ngit log --oneline -5" },
    ],
    escape: "If the reflog doesn't show it, try git fsck --lost-found and inspect the dangling commits it reports.",
  },
  {
    id: "detached-head",
    category: "branches",
    title: "I'm in detached HEAD state",
    summary: "You checked out a commit directly instead of a branch. Any commits you make here can be orphaned — let's anchor them.",
    time: "2 min",
    keywords: "detached head state checkout commit warning",
    steps: [
      { title: "Anchor your current position to a branch", body: "This saves wherever you are right now, including any commits you made while detached.", cmd: "git switch -c rescue-detached" },
      { title: "Verify where you are", body: "You should now be on rescue-detached.", cmd: "git branch --show-current\ngit log --oneline -3" },
      { title: "Go back to your normal branch", body: "Your rescued commits stay safe on rescue-detached to merge or cherry-pick later.", cmd: "git switch {branch}" },
    ],
    escape: "Made commits while detached and already switched away? git reflog shows them; recreate a branch at that hash.",
  },
  {
    id: "wrong-branch-work",
    category: "branches",
    title: "I did work on the wrong branch (not committed yet)",
    summary: "Uncommitted changes usually travel with you when you switch branches. If Git refuses, stash is the ferry.",
    time: "2 min",
    keywords: "wrong branch uncommitted changes switch stash move work",
    steps: [
      { title: "Check what you have", body: "See exactly which files are modified before moving anything.", cmd: "git status" },
      { title: "Try switching directly", body: "If the files don't conflict between branches, your changes come along automatically.", cmd: "git switch {other}" },
      { title: "If Git refuses: stash, switch, pop", body: "Stash parks the changes, then reapplies them on the right branch.", cmd: "git stash push -m \"move to {other}\"\ngit switch {other}\ngit stash pop" },
      { title: "Verify", body: "Your changes should be present on {other}.", cmd: "git status" },
    ],
    escape: "Stash pop conflicted? Your stash is still kept — resolve the conflicts, then git stash drop when you're sure.",
  },
  {
    id: "merge-conflict",
    category: "merge",
    title: "Merge conflict explosion",
    summary: "Git couldn't combine two versions automatically. You have two sane options: resolve it, or abort and rethink.",
    time: "5–15 min",
    keywords: "merge conflict both modified unmerged abort resolve",
    steps: [
      SAFETY,
      { title: "See which files conflict", body: "Files listed as 'both modified' need your decision.", cmd: "git status" },
      { title: "Option A — abort and return to safety", body: "Cancels the merge completely and restores the pre-merge state. No shame in this.", cmd: "git merge --abort" },
      { title: "Option B — resolve each file", body: "Open each conflicted file, remove the <<<<<<< ======= >>>>>>> markers keeping the correct code, then stage it.", cmd: "git add {file}" },
      { title: "Finish the merge", body: "Once every conflict is staged, commit to complete the merge.", cmd: "git commit" },
      { title: "Verify", body: "Working tree clean and history shows the merge.", cmd: "git status\ngit log --oneline --graph -5" },
    ],
    escape: "Halfway through resolving and lost? git merge --abort still works until you commit.",
  },
  {
    id: "rebase-mess",
    category: "merge",
    title: "Rebase went wrong / I'm stuck mid-rebase",
    summary: "Rebases can be aborted cleanly at almost any point. When in doubt, abort and use merge instead.",
    time: "2 min",
    keywords: "rebase stuck conflict abort continue interactive messed up",
    steps: [
      SAFETY,
      { title: "Check the rebase state", body: "Git tells you which step you're on and what it wants.", cmd: "git status" },
      { title: "Abort the rebase", body: "Returns your branch to exactly where it was before the rebase started.", cmd: "git rebase --abort" },
      { title: "Or: resolve and continue", body: "Fix conflicts, stage them, and continue — repeat until done. git rebase --skip drops the current commit.", cmd: "git add {file}\ngit rebase --continue" },
      { title: "Verify", body: "History should read the way you intended.", cmd: "git log --oneline --graph -8" },
    ],
    escape: "Rebase finished but history looks wrong? git reflog shows your branch position before the rebase; reset to it: git reset --hard <hash>.",
  },
  {
    id: "push-rejected",
    category: "remote",
    title: "Push rejected (non-fast-forward)",
    summary: "The remote has commits you don't have locally. Integrate them first — do not reach for --force.",
    time: "3 min",
    keywords: "push rejected non-fast-forward fetch first failed to push refs",
    steps: [
      SAFETY,
      { title: "Fetch the remote state", body: "Downloads remote commits without touching your working tree.", cmd: "git fetch origin" },
      { title: "See what you're missing", body: "Lists commits that are on the remote but not in your branch.", cmd: "git log --oneline HEAD..origin/{branch}" },
      { title: "Integrate: rebase your work on top", body: "Replays your commits after theirs — clean linear history. Use git pull (merge) if your team prefers merge commits.", cmd: "git pull --rebase origin {branch}" },
      { title: "Push again", body: "Now your branch contains their work plus yours.", cmd: "git push origin {branch}" },
      { title: "Verify", body: "Local and remote should match.", cmd: "git status" },
    ],
    escape: "Rebase conflicts you don't understand? git rebase --abort, then use a plain git pull and resolve the merge instead.",
  },
  {
    id: "force-push-damage",
    category: "remote",
    title: "Someone force-pushed and history vanished",
    summary: "Force-push rewrites the remote, but anyone who had the old history locally still has the commits. Recover from a clone or the reflog.",
    time: "5 min",
    keywords: "force push overwritten history lost commits remote rewritten",
    steps: [
      SAFETY,
      { title: "Check your local reflog for the old tip", body: "If you ever had the branch locally, its previous positions are recorded.", cmd: "git reflog show origin/{branch} | head -20" },
      { title: "Pin the old tip to a rescue branch", body: "Replace {hash} with the last good commit before the force-push.", cmd: "git branch rescue-old-history {hash}" },
      { title: "Compare old vs new", body: "See exactly which commits the force-push dropped.", cmd: "git log --oneline origin/{branch}..rescue-old-history" },
      { title: "Restore what's missing", body: "Cherry-pick the missing commits, or coordinate with your team before pushing the rescue branch.", cmd: "git cherry-pick {hash}" },
    ],
    escape: "Nobody has a local copy? Ask the person who force-pushed — their reflog almost certainly has the old tip.",
  },
  {
    id: "diverged-branches",
    category: "remote",
    title: "My branch and the remote have diverged",
    summary: "Both sides have commits the other doesn't. Decide: merge them together, or rebase yours on top.",
    time: "4 min",
    keywords: "diverged ahead behind pull merge rebase different commits",
    steps: [
      SAFETY,
      { title: "Fetch and compare", body: "See both directions of divergence.", cmd: "git fetch origin\ngit log --oneline --left-right --graph HEAD...origin/{branch}" },
      { title: "Option A — merge (safe, keeps both histories)", body: "Creates a merge commit joining the two lines.", cmd: "git pull --no-rebase origin {branch}" },
      { title: "Option B — rebase (clean, rewrites your commits)", body: "Only if your commits aren't shared with anyone else yet.", cmd: "git pull --rebase origin {branch}", warning: "Rebasing commits others already pulled creates duplicate history for them." },
      { title: "Push and verify", body: "Branch should report up to date.", cmd: "git push origin {branch}\ngit status" },
    ],
    escape: "Either path can be undone before pushing: git reset --hard backup-before-rescue.",
  },
  {
    id: "lost-stash",
    category: "lost",
    title: "I lost / dropped a stash",
    summary: "Dropped stashes linger as dangling commits for a while. fsck can find them.",
    time: "4 min",
    keywords: "stash lost dropped recover pop gone fsck dangling",
    steps: [
      SAFETY,
      { title: "Check the stash list first", body: "Maybe it's still there under a different index.", cmd: "git stash list" },
      { title: "Hunt dangling commits", body: "Stash entries are merge commits; look for recent unreachable ones.", cmd: "git fsck --unreachable | grep commit" },
      { title: "Inspect a candidate", body: "Replace {hash} with a candidate hash; a stash shows your stashed diff.", cmd: "git show {hash}" },
      { title: "Restore it", body: "Apply the stash commit's changes back to your working tree.", cmd: "git stash apply {hash}" },
      { title: "Verify", body: "Your changes should be back.", cmd: "git status" },
    ],
    escape: "Found the hash but apply conflicts? git checkout {hash} -- {file} restores individual files from the stash.",
  },
  {
    id: "lost-commits-reflog",
    category: "lost",
    title: "My commits disappeared (reset / checkout accident)",
    summary: "Committed work is almost never truly lost. The reflog is Git's black-box recorder — let's read it.",
    time: "3 min",
    keywords: "lost commits disappeared reset hard reflog recover gone",
    steps: [
      { title: "Read the reflog", body: "Every position HEAD has occupied, newest first. Find the commit you lost.", cmd: "git reflog | head -30" },
      { title: "Pin it to a rescue branch", body: "Replace {hash} with the lost commit's hash.", cmd: "git branch rescue-lost-work {hash}" },
      { title: "Verify the rescue", body: "Your work should be intact on the rescue branch.", cmd: "git log --oneline -5 rescue-lost-work" },
      { title: "Bring it back to your branch", body: "Merge or cherry-pick from the rescue branch when ready.", cmd: "git switch {branch}\ngit merge rescue-lost-work" },
    ],
    escape: "Uncommitted changes destroyed by reset --hard are the one thing reflog can't save. Commit early, commit often — you can always squash later.",
  },
  {
    id: "committed-secret",
    category: "secrets",
    title: "I committed a secret / API key / password",
    summary: "First: rotate the secret — assume it's burned. Then scrub it from history. Order matters.",
    time: "15 min",
    keywords: "secret api key password token committed leaked credential env",
    steps: [
      { title: "Rotate the secret NOW", body: "Revoke/regenerate the key at the provider before anything else. If it was pushed anywhere, treat it as public.", warning: "History rewriting does not un-leak a secret. Rotation is the actual fix.", danger: true },
      SAFETY,
      { title: "Remove the file from the repo and ignore it", body: "Stops future commits from re-adding it.", cmd: "git rm --cached {file}\necho \"{file}\" >> .gitignore\ngit add .gitignore\ngit commit -m \"Remove secret file from tracking\"" },
      { title: "Scrub it from all history", body: "git filter-repo is the recommended tool (install separately). This rewrites every commit.", cmd: "git filter-repo --path {file} --invert-paths", warning: "This rewrites all commit hashes. Everyone with a clone must re-clone. Coordinate with your team.", danger: true },
      { title: "Force-push the cleaned history", body: "Use --force-with-lease so you don't clobber newer work.", cmd: "git push --force-with-lease origin {branch}" },
      { title: "Verify it's gone", body: "No results should come back.", cmd: "git log --all --oneline -- {file}" },
    ],
    escape: "Secret only in the last, unpushed commit? git reset --soft HEAD~1, remove the file, re-commit — no history rewrite needed. Still rotate it if it ever left your machine.",
  },
  {
    id: "big-file-committed",
    category: "secrets",
    title: "I committed a huge file and push fails / repo is bloated",
    summary: "Git remembers big files forever. Remove it from history, not just from the latest commit.",
    time: "10 min",
    keywords: "big large file push fails size limit bloated binary video",
    steps: [
      SAFETY,
      { title: "Confirm the culprit", body: "Check the file's size in the repo.", cmd: "git log --all --oneline -- {file}\nls -lh {file}" },
      { title: "Stop tracking it going forward", body: "Add it to .gitignore so it can't sneak back.", cmd: "git rm --cached {file}\necho \"{file}\" >> .gitignore\ngit commit -am \"Stop tracking large file\"" },
      { title: "Purge it from history", body: "git filter-repo removes it from every commit.", cmd: "git filter-repo --path {file} --invert-paths", warning: "Rewrites all hashes; collaborators must re-clone.", danger: true },
      { title: "Force-push and verify", body: "Push the slimmed history and confirm the file is gone from the log.", cmd: "git push --force-with-lease origin {branch}\ngit log --all --oneline -- {file}" },
    ],
    escape: "Need the file versioned? Use Git LFS for large binaries instead of committing them raw.",
  },
  {
    id: "permission-denied",
    category: "remote",
    title: "Permission denied (publickey) / authentication failed",
    summary: "Git can't prove who you are to the remote. Usually a missing SSH key, wrong remote URL, or expired token.",
    time: "5 min",
    keywords: "permission denied publickey authentication failed ssh https token 403",
    steps: [
      { title: "Check which remote URL you're using", body: "SSH URLs look like git@github.com:…; HTTPS URLs start with https://.", cmd: "git remote -v" },
      { title: "Test your SSH connection (SSH remotes)", body: "GitHub answers with your username if the key works.", cmd: "ssh -T git@github.com" },
      { title: "List your keys and load one", body: "If no key exists, generate one and add the public half to your GitHub account settings.", cmd: "ls ~/.ssh\nssh-add ~/.ssh/id_ed25519" },
      { title: "Or switch the remote to HTTPS", body: "HTTPS uses a personal access token instead of SSH keys.", cmd: "git remote set-url origin https://github.com/OWNER/REPO.git" },
      { title: "Verify by fetching", body: "A clean fetch means authentication works.", cmd: "git fetch origin" },
    ],
    escape: "Still failing? Check the repo actually exists and your account has access — a 404 from GitHub often means 'no permission', not 'not found'.",
  },
];

/* Error pattern matching: [regex, planId, friendly label] */
const ERROR_PATTERNS = [
  [/non-fast-forward|fetch first|failed to push some refs|rejected.*main/i, "push-rejected", "Push rejected — the remote has commits you don't"],
  [/CONFLICT|both modified|automatic merge failed|unmerged paths/i, "merge-conflict", "Merge conflict"],
  [/detached HEAD/i, "detached-head", "Detached HEAD state"],
  [/permission denied \(publickey\)|authentication failed|403|invalid username or password/i, "permission-denied", "Authentication / permission problem"],
  [/have diverged|divergent branches/i, "diverged-branches", "Branches have diverged"],
  [/rebase.*in progress|interactive rebase|pick.*edit.*squash/i, "rebase-mess", "Stuck mid-rebase"],
  [/stash.*(not found|no stash)|no stash entries/i, "lost-stash", "Stash problem"],
  [/file.*exceeds|large files detected|GH001|size limit/i, "big-file-committed", "Oversized file blocking the push"],
  [/secret|api[_-]?key|password.*committed|credential/i, "committed-secret", "Possible committed secret"],
  [/branch.*not found|pathspec.*did not match/i, "deleted-branch", "Missing branch or path"],
];

const EXAMPLES = {
  rejected: "! [rejected]        main -> main (non-fast-forward)\nerror: failed to push some refs to 'https://github.com/you/repo.git'\nhint: Updates were rejected because the remote contains work that you do not have locally.",
  conflict: "CONFLICT (content): Merge conflict in src/app.js\nAutomatic merge failed; fix conflicts and then commit the result.",
  detached: "Note: switching to 'abc1234'.\nYou are in 'detached HEAD' state. You can look around, make experimental changes and commit them.",
  permission: "git@github.com: Permission denied (publickey).\nfatal: Could not read from remote repository.",
};

const state = { category: "all", query: "", openPlan: null, done: new Set() };

const $ = (sel) => document.querySelector(sel);

function vars() {
  return {
    branch: $("#var-branch").value.trim() || "main",
    other: $("#var-other").value.trim() || "feature",
    file: $("#var-file").value.trim() || "src/app.js",
    hash: $("#var-hash").value.trim() || "abc1234",
  };
}

function fill(text) {
  const v = vars();
  return text.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? `{${k}}`);
}

function esc(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function categoryLabel(id) {
  const c = CATEGORIES.find((x) => x.id === id);
  return c ? c.label : id;
}

function renderFilters() {
  const wrap = $("#category-filters");
  const all = [{ id: "all", label: "🚑 All disasters" }, ...CATEGORIES];
  wrap.innerHTML = all.map((c) =>
    `<button type="button" class="filter-btn${state.category === c.id ? " active" : ""}" data-cat="${c.id}">${esc(c.label)}</button>`
  ).join("");
  wrap.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => { state.category = btn.dataset.cat; renderFilters(); renderGrid(); });
  });
}

function visiblePlans() {
  const q = state.query.toLowerCase();
  return PLANS.filter((p) =>
    (state.category === "all" || p.category === state.category) &&
    (!q || (p.title + " " + p.summary + " " + p.keywords).toLowerCase().includes(q))
  );
}

function renderGrid() {
  const plans = visiblePlans();
  $("#plan-grid").innerHTML = plans.map((p) => `
    <button type="button" class="plan-card" data-plan="${p.id}">
      <span class="cat">${esc(categoryLabel(p.category))}</span>
      <h3>${esc(p.title)}</h3>
      <p>${esc(p.summary)}</p>
      <span class="meta"><span>⏱ ${esc(p.time)}</span><span>${p.steps.length} steps →</span></span>
    </button>`).join("");
  $("#no-results").hidden = plans.length > 0;
  document.querySelectorAll(".plan-card").forEach((card) => {
    card.addEventListener("click", () => openPlan(card.dataset.plan, true));
  });
}

function openPlan(id, scroll) {
  const plan = PLANS.find((p) => p.id === id);
  if (!plan) return;
  state.openPlan = id;
  state.done = new Set();
  renderDetail(plan);
  if (scroll) $("#plan-detail").scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderDetail(plan) {
  const el = $("#plan-detail");
  el.hidden = false;
  const pct = Math.round((state.done.size / plan.steps.length) * 100);
  el.innerHTML = `
    <span class="cat">${esc(categoryLabel(plan.category))}</span>
    <h2>${esc(plan.title)}</h2>
    <p class="summary">${esc(fill(plan.summary))}</p>
    <div class="detail-meta"><span>⏱ About ${esc(plan.time)}</span><span>${plan.steps.length} steps</span><span>${state.done.size}/${plan.steps.length} done</span></div>
    <div class="progress-wrap" aria-hidden="true"><div class="progress-bar" style="width:${pct}%"></div></div>
    <ol class="steps">
      ${plan.steps.map((s, i) => `
      <li class="step${state.done.has(i) ? " done" : ""}">
        <div class="step-head">
          <input class="step-check" type="checkbox" data-step="${i}" ${state.done.has(i) ? "checked" : ""}
            aria-label="Mark step ${i + 1} done">
          <div>
            <h3>${i + 1}. ${esc(fill(s.title))}</h3>
            <p>${esc(fill(s.body))}</p>
          </div>
        </div>
        ${s.cmd ? `<div class="cmd-row"><div class="cmd">${esc(fill(s.cmd))}</div>
          <button type="button" class="copy-btn" data-copy="${esc(fill(s.cmd))}">Copy</button></div>` : ""}
        ${s.warning ? `<div class="warning${s.danger ? " danger" : ""}">⚠️ ${esc(fill(s.warning))}</div>` : ""}
      </li>`).join("")}
    </ol>
    <div class="escape"><h3>🪂 Escape hatch</h3><p>${esc(fill(plan.escape))}</p></div>
    ${state.done.size === plan.steps.length ? `<p class="survived">✅ You survived. Breathe — and maybe push that backup branch somewhere safe.</p>` : ""}
  `;
  el.querySelectorAll(".step-check").forEach((box) => {
    box.addEventListener("change", () => {
      const i = Number(box.dataset.step);
      if (box.checked) state.done.add(i); else state.done.delete(i);
      renderDetail(plan);
    });
  });
  el.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.textContent = "Copied ✓";
        btn.classList.add("copied");
        setTimeout(() => { btn.textContent = "Copy"; btn.classList.remove("copied"); }, 1600);
      } catch {
        btn.textContent = "Select & copy manually";
      }
    });
  });
}

function diagnose() {
  const text = $("#error-input").value;
  const result = $("#diagnose-result");
  if (!text.trim()) {
    result.className = "diagnose-result miss";
    result.textContent = "Paste an error first — or pick a disaster below.";
    return;
  }
  for (const [pattern, planId, label] of ERROR_PATTERNS) {
    if (pattern.test(text)) {
      result.className = "diagnose-result ok";
      result.textContent = `Diagnosis: ${label}. Opening your rescue plan…`;
      openPlan(planId, true);
      return;
    }
  }
  result.className = "diagnose-result miss";
  result.textContent = "No exact match. Golden rule: run git status, make a backup branch, then browse the plans below.";
  $("#plans").scrollIntoView({ behavior: "smooth" });
}

function init() {
  $("#stat-plans").textContent = String(PLANS.length);
  renderFilters();
  renderGrid();
  $("#diagnose-btn").addEventListener("click", diagnose);
  $("#diagnose-clear").addEventListener("click", () => {
    $("#error-input").value = "";
    $("#diagnose-result").textContent = "";
  });
  document.querySelectorAll("[data-example]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("#error-input").value = EXAMPLES[btn.dataset.example] || "";
      diagnose();
    });
  });
  $("#plan-search").addEventListener("input", (e) => { state.query = e.target.value; renderGrid(); });
  ["var-branch", "var-other", "var-file", "var-hash"].forEach((id) => {
    document.getElementById(id).addEventListener("input", () => {
      if (state.openPlan) renderDetail(PLANS.find((p) => p.id === state.openPlan));
    });
  });
}

document.addEventListener("DOMContentLoaded", init);
