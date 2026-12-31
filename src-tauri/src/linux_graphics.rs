//! Workaround for blank or flickering windows on Linux with NVIDIA graphics.
//! See https://v2.tauri.app/develop/debug/linux-graphics/
//!
//! Only used when NVIDIA's own driver is loaded: turning off the DMABUF
//! renderer makes drawing slower, and other graphics cards don't need it.

use std::ffi::OsStr;
use std::path::Path;

/// The first fixes some crashes on Wayland. The second fixes the blank window.
const WORKAROUNDS: [&str; 2] = ["__NV_DISABLE_EXPLICIT_SYNC", "WEBKIT_DISABLE_DMABUF_RENDERER"];

/// This folder exists only while NVIDIA's own driver is loaded (not nouveau).
const NVIDIA_DRIVER: &str = "/proc/driver/nvidia";

/// The variables to set to "1": none without an NVIDIA driver, and never one
/// the user has already set, whatever its value.
fn to_set(nvidia: bool, is_set: impl Fn(&OsStr) -> bool) -> Vec<&'static str> {
    if !nvidia {
        return vec![];
    }
    WORKAROUNDS.into_iter().filter(|name| !is_set(OsStr::new(name))).collect()
}

/// Call before anything else starts: changing the environment isn't safe once
/// other threads are running, and WebKit reads these when it starts.
pub fn apply() {
    for name in to_set(Path::new(NVIDIA_DRIVER).exists(), |n| std::env::var_os(n).is_some()) {
        std::env::set_var(name, "1");
    }
}

#[cfg(test)]
mod tests {
    use super::{to_set, WORKAROUNDS};

    #[test]
    fn sets_both_when_not_set() {
        assert_eq!(to_set(true, |_| false), WORKAROUNDS);
    }

    #[test]
    fn leaves_what_the_user_already_set() {
        assert_eq!(to_set(true, |n| n == "WEBKIT_DISABLE_DMABUF_RENDERER"), ["__NV_DISABLE_EXPLICIT_SYNC"]);
        assert_eq!(to_set(true, |n| n == "__NV_DISABLE_EXPLICIT_SYNC"), ["WEBKIT_DISABLE_DMABUF_RENDERER"]);
        assert!(to_set(true, |_| true).is_empty());
    }

    #[test]
    fn does_nothing_without_an_nvidia_driver() {
        assert!(to_set(false, |_| false).is_empty());
    }
}
