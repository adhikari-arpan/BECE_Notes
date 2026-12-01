#!/usr/bin/env node
/**
 * Keeps the two repositories in step:
 *   - BECE_Notes-originals (private): the clean files. The owner pushes here.
 *   - BECE-Vault (public): the same content, with every PDF and image watermarked.
 *
 * Commands (run by the workflows in .github/workflows):
 *   publish  <originals> <public> <before> <after>   replay new private commits onto the public repo, stamped
 *   pr       <pr-checkout> <base-sha> <originals> <pr-number>
 *                                                    stamp a pull request's new PDFs/images in place and keep
 *                                                    the clean versions on branch incoming/pr-<n> of the originals
 *   syncback <public> <originals> <before> <after>   copy merged public commits back to the private repo,
 *                                                    using the clean versions saved for that pull request
 *
 * Every replayed commit keeps its author, date and message; only the committer is the bot. Commits made
 * by the bot are skipped by the other direction, so nothing loops.
 *
 * The repos are several GB, so the workflows use partial, sparse checkouts (only .github/ and Website/
 * on disk, file contents fetched on demand). Changed files are written, staged with `--sparse` and
 * committed one commit at a time, then cleared from disk again, so a run never needs the whole library.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

// The bot's GitHub account (bece-vault-bot), so its commits link to a profile. Older bot commits used
// OLD_BOT_EMAILS and are still recognised as the bot's.
const BOT = { name: 'BECE Vault Bot', email: '362016803+bece-vault-bot@users.noreply.github.com' };
const OLD_BOT_EMAILS = ['bot@notes.arpanadhikari7.com.np'];
const isBot = (email) => email === BOT.email || OLD_BOT_EMAILS.includes(email);
const MEDIA = /\.(pdf|jpe?g|png)$/i;
const ZERO = /^0+$/;
const WATERMARK = path.resolve(process.env.WATERMARK_SCRIPT ?? 'Website/scripts/watermark.mjs');

const git = (cwd, args, opts = {}) =>
  execFileSync('git', ['-c', 'core.quotePath=false', ...args], { cwd, encoding: 'utf8', maxBuffer: 1 << 28, ...opts });
const gitBuf = (cwd, args) => execFileSync('git', args, { cwd, maxBuffer: 1 << 30 });

/** Watermarks the given files in place (skips ones already stamped). A file that can't be stamped
 * (damaged, encrypted, or an LFS pointer) is reported but doesn't stop the sync. */
function stamp(files) {
  for (let i = 0; i < files.length; i += 40) {
    try { execFileSync('node', [WATERMARK, ...files.slice(i, i + 40)], { stdio: 'inherit' }); }
    catch { console.warn('::warning::Some files could not be watermarked (see FAILED lines above).'); }
  }
}
function unstamped(files) {
  const out = [];
  for (let i = 0; i < files.length; i += 40) {
    try { execFileSync('node', [WATERMARK, '--check', ...files.slice(i, i + 40)], { encoding: 'utf8' }); }
    catch (err) { out.push(...String(err.stdout).split('\n').filter((l) => l.startsWith('unstamped  ')).map((l) => l.slice(11).trim())); }
  }
  return out;
}

/** Commits in before..after (oldest first) not made by the bot, with their metadata. */
function commitsToReplay(repo, before, after) {
  const range = ZERO.test(before) ? after : `${before}..${after}`;
  const out = git(repo, ['log', '--reverse', '--first-parent', '--format=%H%x1f%an%x1f%ae%x1f%aI%x1f%cn%x1f%ce%x1f%B%x1e', range]);
  return out.split('\x1e').map((r) => r.trim()).filter(Boolean).map((r) => {
    const [sha, an, ae, ad, cn, ce, ...msg] = r.split('\x1f');
    return { sha, an, ae, ad, cn, ce, message: msg.join('\x1f').trim() };
  }).filter((c) => !isBot(c.ce));
}

/** Files changed by a commit against its first parent: [status, path, newPath?, score?] (score 100 = unchanged content). */
function changes(repo, sha) {
  // A merge commit ("Create a merge commit" on a pull request) is compared with its first parent, i.e. main
  // before the merge, so it brings the whole pull request; a plain diff-tree would show it as changing nothing.
  const parents = git(repo, ['rev-list', '--parents', '-n', '1', sha]).trim().split(' ').slice(1);
  const target = parents.length > 1 ? [parents[0], sha] : ['--root', sha];
  // A folder reorganisation renames thousands of files in one commit: lift git's rename-detection limit.
  const out = git(repo, ['-c', 'diff.renameLimit=100000', 'diff-tree', '-r', '-M', '--no-commit-id', '--name-status', '-z', ...target]);
  const parts = out.split('\0').filter((p, i, a) => i < a.length - 1 || p);
  const list = [];
  for (let i = 0; i < parts.length;) {
    const status = parts[i++];
    if (status[0] === 'R' || status[0] === 'C') list.push([status[0], parts[i++], parts[i++], Number(status.slice(1))]);
    else list.push([status[0], parts[i++]]);
  }
  return list;
}

/**
 * Pure renames (same content, new path) are applied in the destination's index only: its own copy of
 * the file, already watermarked or clean as that repo keeps it, moves to the new path. Nothing is
 * re-stamped or re-uploaded, so moving folders around costs no space. Returns the renames it couldn't
 * apply (the old path isn't in the destination), which are then copied over as usual.
 */
function moveInIndex(repo, renames) {
  if (!renames.length) return [];
  const index = new Map();
  for (const line of git(repo, ['ls-files', '-s', '-z']).split('\0')) {
    const tab = line.indexOf('\t');
    if (tab > 0) index.set(line.slice(tab + 1), line.slice(0, tab).split(' '));
  }
  const info = [], missed = [];
  for (const [from, to] of renames) {
    const entry = index.get(from);
    if (!entry) { missed.push([from, to]); continue; }
    const [mode, blob] = entry;
    info.push(`0 ${'0'.repeat(40)}\t${from}`, `${mode} ${blob}\t${to}`);
  }
  if (info.length) git(repo, ['update-index', '--index-info'], { input: info.join('\n') + '\n' });
  return missed;
}

function writeFrom(srcRepo, sha, file, destRepo, destFile = file) {
  const dest = path.join(destRepo, destFile);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, gitBuf(srcRepo, ['show', `${sha}:${file}`]));
  return dest;
}

const exists = (repo, rev, file) => { try { git(repo, ['cat-file', '-e', `${rev}:${file}`]); return true; } catch { return false; } };

/** Stages files written into (or removed from) a sparse checkout. */
function stage(repo, { changed = [], removed = [] }) {
  for (let i = 0; i < changed.length; i += 200) git(repo, ['add', '--sparse', '-f', '--', ...changed.slice(i, i + 200)]);
  for (let i = 0; i < removed.length; i += 200) git(repo, ['rm', '--sparse', '-q', '--cached', '--ignore-unmatch', '--', ...removed.slice(i, i + 200)]);
}

/** Clears files outside the sparse checkout from disk again after a commit, keeping the runner's disk free. */
function tidy(repo) {
  try { git(repo, ['sparse-checkout', 'reapply']); } catch { /* not a sparse checkout */ }
}

function commitAs(repo, c, extraMessage = '') {
  git(repo, ['commit', '--allow-empty', '-q', '-m', c.message + extraMessage], {
    env: { ...process.env, GIT_AUTHOR_NAME: c.an, GIT_AUTHOR_EMAIL: c.ae, GIT_AUTHOR_DATE: c.ad,
      GIT_COMMITTER_NAME: BOT.name, GIT_COMMITTER_EMAIL: BOT.email },
  });
  tidy(repo);
}

const BOT_ENV = () => ({ ...process.env, GIT_AUTHOR_NAME: BOT.name, GIT_AUTHOR_EMAIL: BOT.email, GIT_COMMITTER_NAME: BOT.name, GIT_COMMITTER_EMAIL: BOT.email });

/** Applies one commit's changes from `src` into `dest` (written and staged); `onMedia` handles PDFs/images. */
function applyCommit(src, dest, c, onMedia) {
  const changed = [], removed = [];
  const all = changes(src, c.sha);
  const pure = all.filter(([status, , , score]) => status === 'R' && score === 100);
  const missed = new Set(moveInIndex(dest, pure.map(([, a, b]) => [a, b])).map(([a]) => a));
  for (const [status, a, b, score] of all) {
    if (status === 'R' && score === 100 && !missed.has(a)) { fs.rmSync(path.join(dest, a), { force: true }); continue; }
    if (status === 'D') { fs.rmSync(path.join(dest, a), { force: true }); removed.push(a); continue; }
    if (status === 'R') { fs.rmSync(path.join(dest, a), { force: true }); removed.push(a); }
    const file = status === 'R' || status === 'C' ? b : a;
    const written = writeFrom(src, c.sha, file, dest);
    changed.push(file);
    if (MEDIA.test(file)) onMedia(file, written);
  }
  return { changed, removed };
}

/* ------------------------------------------------------------------ */

function publish(originals, pub, before, after) {
  const commits = commitsToReplay(originals, before, after);
  for (const c of commits) {
    const media = [];
    const touched = applyCommit(originals, pub, c, (_, written) => media.push(written));
    stamp(media);
    stage(pub, touched);
    commitAs(pub, c);
    console.log(`published ${c.sha.slice(0, 8)} ${c.message.split('\n')[0]}`);
  }
  if (commits.length) git(pub, ['push', 'origin', 'HEAD:main']);
}

function pr(prRepo, baseSha, originals, number) {
  const files = git(prRepo, ['diff', '--name-only', '--diff-filter=AMR', '-z', `${baseSha}...HEAD`]).split('\0').filter((f) => MEDIA.test(f));
  for (const f of files) writeFrom(prRepo, 'HEAD', f, prRepo); // bring the PR's files onto disk (sparse checkout)
  // `unstamped` returns the paths exactly as passed.
  const todo = new Set(unstamped(files.map((f) => path.join(prRepo, f))));
  const pending = files.filter((f) => todo.has(path.join(prRepo, f)));
  if (!pending.length) { console.log('All PDFs and images in this pull request are watermarked.'); return; }

  // Keep the clean versions privately before anything is changed.
  const branch = `incoming/pr-${number}`;
  try { git(originals, ['fetch', 'origin', branch]); git(originals, ['checkout', '-B', branch, 'FETCH_HEAD']); }
  catch { git(originals, ['checkout', '-B', branch, 'origin/main']); }
  for (const f of pending) {
    const dest = path.join(originals, f);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(prRepo, f), dest);
  }
  stage(originals, { changed: pending });
  git(originals, ['commit', '-q', '--allow-empty', '-m', `Originals from pull request #${number}`], { env: BOT_ENV() });
  git(originals, ['push', '-f', 'origin', `${branch}:${branch}`]);

  stamp(pending.map((f) => path.join(prRepo, f)));
  stage(prRepo, { changed: pending });
  git(prRepo, ['commit', '-q', '-m', 'Add BECE Vault watermark'], { env: BOT_ENV() });
  git(prRepo, ['push', 'origin', 'HEAD']);
  console.log(`Watermarked ${pending.length} file(s); the check will run again on the new commit.`);
}

function syncback(pub, originals, before, after) {
  const commits = commitsToReplay(pub, before, after);
  const branches = git(originals, ['ls-remote', '--heads', 'origin', 'incoming/*']).split('\n').filter(Boolean).map((l) => l.split('\trefs/heads/')[1]);
  const stampedAfter = [];
  for (const c of commits) {
    // A squash merge's title ends with "(#12)", a merge commit's starts "Merge pull request #12": its clean originals are on incoming/pr-12.
    const title = c.message.split('\n')[0];
    const prNumber = (/\(#(\d+)\)\s*$/.exec(title) ?? /^Merge pull request #(\d+)\b/.exec(title))?.[1];
    const branch = prNumber && branches.includes(`incoming/pr-${prNumber}`) ? `incoming/pr-${prNumber}` : null;
    if (branch) git(originals, ['fetch', '-q', 'origin', `${branch}:${branch}`]);
    const touched = applyCommit(pub, originals, c, (file, written) => {
      if (branch) {
        try { fs.writeFileSync(written, gitBuf(originals, ['show', `${branch}:${file}`])); return; } catch { /* not saved: keep public copy */ }
      }
      stampedAfter.push(file); // checked against public main below
    });
    stage(originals, touched);
    commitAs(originals, c);
    if (branch) git(originals, ['push', 'origin', '--delete', branch]);
    console.log(`synced ${c.sha.slice(0, 8)} ${c.message.split('\n')[0]}`);
  }
  if (commits.length) git(originals, ['push', 'origin', 'HEAD:main']);

  // Safety net: anything that reached public main without a watermark (e.g. edited on GitHub) is stamped now.
  const candidates = [...new Set(stampedAfter)].filter((f) => exists(pub, 'HEAD', f));
  candidates.forEach((f) => writeFrom(pub, 'HEAD', f, pub));
  const todo = new Set(unstamped(candidates.map((f) => path.join(pub, f))));
  const pending = candidates.filter((f) => todo.has(path.join(pub, f)));
  if (pending.length) {
    stamp(pending.map((f) => path.join(pub, f)));
    stage(pub, { changed: pending });
    git(pub, ['commit', '-q', '-m', 'Add BECE Vault watermark'], { env: BOT_ENV() });
    git(pub, ['push', 'origin', 'HEAD:main']);
  }
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'publish') publish(...args);
else if (cmd === 'pr') pr(...args);
else if (cmd === 'syncback') syncback(...args);
else { console.error('usage: sync.mjs publish|pr|syncback ...'); process.exit(2); }
