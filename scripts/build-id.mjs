import { spawnSync } from 'node:child_process';

const isRevision = value => /^[a-f0-9]{40}$/i.test(value);

// Workers Builds packages the committed WASM, so the release revision is known
// here, after compilation. Resolve HEAD on every local preview refresh, too.
export function buildId(root, env = process.env) {
  const commit = [env.WORKERS_CI_COMMIT_SHA, env.CF_PAGES_COMMIT_SHA, env.CF_COMMIT_SHA, env.GITHUB_SHA]
    .find(isRevision);
  if (commit) return commit.slice(0, 8).toLowerCase();
  const git = spawnSync('git', ['rev-parse', '--verify', 'HEAD'], {
    cwd: root, encoding: 'utf8', windowsHide: true,
  });
  const head = git.stdout?.trim();
  return git.status === 0 && isRevision(head) ? head.slice(0, 8) : 'development';
}
