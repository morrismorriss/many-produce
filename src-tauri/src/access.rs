//! Which folders the app may touch.
//!
//! Every path the web side sends is relative to a folder approved by the
//! user, and goes through `resolve` with that folder. Nothing here is tied to
//! there being only one: the approved list holds several, and each is its own
//! root, so approving one never opens up another.

use std::fs;
use std::io::ErrorKind;
use std::path::{Component, Path, PathBuf};

/// Resolve a path inside `root`, refusing anything that leads outside it:
/// "..", absolute paths, and links (symlinks, or junctions on Windows) whose
/// target is elsewhere. Works for files that don't exist yet.
///
/// Only links are followed to their real path. Ordinary files and folders
/// can't lead outside, and some cloud drives don't support looking up a real path.
pub fn resolve(root: &Path, rel: &str) -> Result<PathBuf, String> {
    let rel_path = Path::new(rel);
    let mut at = root.to_path_buf();
    let mut missing = false;
    for c in rel_path.components() {
        match c {
            Component::CurDir => continue,
            Component::Normal(name) => at.push(name),
            _ => return Err(format!("Path not allowed: {rel}")),
        }
        if missing {
            continue; // nothing below a missing folder exists, but keep checking for ".."
        }
        match fs::symlink_metadata(&at) {
            Ok(m) if m.file_type().is_symlink() => {
                if !leads_inside(root, &at) {
                    return Err(format!(
                        "{rel} is, or is inside, a link to somewhere outside the folder you chose, so Many Produce won't use it. Replace the link with the real file or folder."
                    ));
                }
            }
            Ok(_) => {}
            Err(e) if matches!(e.kind(), ErrorKind::NotFound | ErrorKind::NotADirectory) => missing = true,
            Err(e) => return Err(format!("{rel}: {e}")),
        }
    }
    Ok(root.join(rel_path))
}

/// Whether a link's real target is inside `root`. A broken link counts as
/// outside: writing to it would create its target, wherever that is.
fn leads_inside(root: &Path, link: &Path) -> bool {
    match (root.canonicalize(), link.canonicalize()) {
        (Ok(root), Ok(target)) => target.starts_with(root),
        _ => false,
    }
}

/// A folder's real path, as kept in the approved list.
pub fn canon(p: &Path) -> String {
    p.canonicalize().unwrap_or_else(|_| p.to_path_buf()).to_string_lossy().to_string()
}

#[derive(Debug, PartialEq)]
pub enum Approval {
    Approved,
    /// Updating from a version that kept no list: the user has to confirm.
    Ask,
    Refused,
}

/// Whether a folder may be opened. `approved` is None when no list was ever saved.
pub fn approval(approved: Option<&[String]>, folder: &Path) -> Approval {
    match approved {
        _ if !folder.is_absolute() => Approval::Refused,
        Some(list) if list.contains(&canon(folder)) => Approval::Approved,
        Some(_) => Approval::Refused,
        // Every vault that was ever opened has this folder, so don't ask about anything else.
        None if folder.join(".manyproduce").is_dir() => Approval::Ask,
        None => Approval::Refused,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_escapes() {
        let r = Path::new("/vault");
        for bad in ["../etc/passwd", "/etc/passwd", "ledger/../../x", "new/folder/../../../x", ".."] {
            assert!(resolve(r, bad).is_err(), "{bad}");
        }
        assert_eq!(resolve(r, "ledger/2026.csv").unwrap(), r.join("ledger/2026.csv"));
        assert_eq!(resolve(r, "").unwrap(), r);
    }

    #[test]
    fn only_approved_folders_open() {
        let t = Temp::new("approval");
        let (a, b, other) = (t.dir("a"), t.dir("b"), t.dir("a-other"));
        let list = vec![canon(&a), canon(&b)];
        assert_eq!(approval(Some(&list), &a), Approval::Approved);
        assert_eq!(approval(Some(&list), &b), Approval::Approved);
        // Same first letters, a folder inside, a folder above, and no list entries.
        for bad in [&other, &t.dir("a/inside"), &t.0, Path::new("/"), Path::new("a")] {
            assert_eq!(approval(Some(&list), bad), Approval::Refused, "{bad:?}");
        }
        assert_eq!(approval(Some(&[]), &a), Approval::Refused);
    }

    #[test]
    fn asks_when_no_list_was_ever_saved() {
        let t = Temp::new("first-run");
        t.dir("vault/.manyproduce");
        assert_eq!(approval(None, &t.0.join("vault")), Approval::Ask);
        assert_eq!(approval(None, &t.dir("not-a-vault")), Approval::Refused);
        assert_eq!(approval(None, Path::new("/")), Approval::Refused);
        assert_eq!(approval(None, &t.0.join("gone")), Approval::Refused);
        assert_eq!(approval(None, Path::new("vault")), Approval::Refused);
    }

    /// A folder that's removed when the test ends.
    pub struct Temp(pub PathBuf);
    impl Temp {
        pub fn new(name: &str) -> Self {
            let d = std::env::temp_dir().join(format!("many-produce-test-{}-{name}", std::process::id()));
            let _ = fs::remove_dir_all(&d);
            fs::create_dir_all(&d).unwrap();
            Temp(d)
        }
        pub fn dir(&self, name: &str) -> PathBuf {
            let d = self.0.join(name);
            fs::create_dir_all(&d).unwrap();
            d
        }
    }
    impl Drop for Temp {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    #[cfg(unix)]
    mod links {
        use super::*;
        use std::os::unix::fs::symlink;

        #[test]
        fn blocks_links_that_lead_outside() {
            let t = Temp::new("links");
            let (vault, outside) = (t.dir("vault"), t.dir("outside"));
            fs::write(outside.join("secret.md"), "x").unwrap();
            symlink(&outside, vault.join("people")).unwrap();
            symlink(outside.join("secret.md"), vault.join("note.md")).unwrap();
            symlink("../outside", vault.join("relative")).unwrap();
            symlink(outside.join("not-there.md"), vault.join("broken.md")).unwrap();
            for bad in [
                "people", "people/secret.md", "people/new.md", "people/new/folder/file.md", // a linked folder, and new files in it
                "note.md", "relative/secret.md", "broken.md", "./people/secret.md",
            ] {
                assert!(resolve(&vault, bad).is_err(), "{bad}");
            }
        }

        #[test]
        fn blocks_a_link_to_a_folder_with_a_similar_name() {
            let t = Temp::new("similar");
            let (vault, similar) = (t.dir("vault"), t.dir("vault-old"));
            symlink(&similar, vault.join("old")).unwrap();
            assert!(resolve(&vault, "old/a.md").is_err());
        }

        #[test]
        fn allows_links_inside_the_vault_and_a_linked_vault() {
            let t = Temp::new("inside");
            let vault = t.dir("vault");
            fs::create_dir_all(vault.join("people")).unwrap();
            symlink(vault.join("people"), vault.join("cast")).unwrap();
            assert!(resolve(&vault, "cast/new.md").is_ok());
            // The folder they picked may be a link itself (Google Drive does this on a Mac).
            symlink(&vault, t.0.join("shortcut")).unwrap();
            assert!(resolve(&t.0.join("shortcut"), "people/new.md").is_ok());
            assert!(resolve(&t.0.join("shortcut"), "cast/new.md").is_ok());
        }

        #[test]
        fn one_approved_folder_does_not_open_another() {
            let t = Temp::new("several");
            let (a, b) = (t.dir("a"), t.dir("b"));
            symlink(&b, a.join("b")).unwrap();
            assert!(resolve(&a, "x.md").is_ok() && resolve(&b, "x.md").is_ok());
            assert!(resolve(&a, "b/x.md").is_err());
        }
    }
}
