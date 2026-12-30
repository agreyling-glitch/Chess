use std::{env, process::Command};

fn git(args: &[&str]) -> Option<String> {
    let output = Command::new("git").args(args).output().ok()?;
    output
        .status
        .success()
        .then(|| String::from_utf8_lossy(&output.stdout).trim().to_owned())
}

fn watch_git_path(name: &str) {
    if let Some(path) = git(&["rev-parse", "--git-path", name]) {
        println!("cargo:rerun-if-changed={path}");
    }
}

fn main() {
    let sources = [
        "WORKERS_CI_COMMIT_SHA",
        "CF_PAGES_COMMIT_SHA",
        "CF_COMMIT_SHA",
        "GITHUB_SHA",
    ];
    for name in sources {
        println!("cargo:rerun-if-env-changed={name}");
    }
    // HEAD usually names a branch. Committing changes the ref, not HEAD itself.
    // Ask Git for both paths so this also works in linked worktrees.
    watch_git_path("HEAD");
    if let Some(branch) = git(&["symbolic-ref", "--quiet", "HEAD"]) {
        watch_git_path(&branch);
    }
    let revision = sources
        .into_iter()
        .filter_map(|name| env::var(name).ok())
        .find(|value| value.len() == 40 && value.bytes().all(|b| b.is_ascii_hexdigit()))
        .or_else(|| git(&["rev-parse", "--verify", "HEAD"]));
    let id = revision
        .as_deref()
        .and_then(|sha| sha.get(..8))
        .unwrap_or("development");
    println!("cargo:rustc-env=IRONWOOD_BUILD_ID={id}");
}
