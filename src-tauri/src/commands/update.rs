//! Updating Reverb to a newer release: looking for one, downloading it and
//! installing it. The frontend's update controller decides when.
//!
//! The updater plugin finds the release, downloads it and checks it against
//! the updater key Reverb shipped with. Installing is the plugin's too, except
//! for an .rpm install, which Reverb does itself (see [`rpm`]).

use std::sync::{Arc, Mutex, MutexGuard, PoisonError};

use serde::Serialize;
use tauri::{AppHandle, State};
use tauri_plugin_updater::{Update, UpdaterExt};

use crate::error::ReverbError;

/// The release the last check found, and its package once downloaded.
#[derive(Default)]
pub struct PendingUpdate(Mutex<Option<Pending>>);

struct Pending {
    update: Update,
    /// The downloaded package, already checked against the updater key.
    package: Option<Arc<Vec<u8>>>,
}

impl PendingUpdate {
    fn lock(&self) -> MutexGuard<'_, Option<Pending>> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner)
    }
}

/// A newer release, as the update panel shows it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    version: String,
    /// Release notes, Markdown.
    notes: String,
    /// When the release was published (RFC 3339).
    date: Option<String>,
}

fn info_of(update: &Update) -> UpdateInfo {
    UpdateInfo {
        version: update.version.clone(),
        notes: update.body.clone().unwrap_or_default(),
        date: update
            .date
            .and_then(|d| chrono::DateTime::from_timestamp(d.unix_timestamp(), d.nanosecond()))
            .map(|d| d.to_rfc3339()),
    }
}

/// The plugin's message alone stops at "error sending request for url (…)";
/// the reason (DNS, TLS, a refused connection) is further down the chain.
fn update_error(e: tauri_plugin_updater::Error) -> ReverbError {
    let mut message = e.to_string();
    let mut source = std::error::Error::source(&e);
    while let Some(cause) = source {
        message.push_str(": ");
        message.push_str(&cause.to_string());
        source = cause.source();
    }
    ReverbError::Update(message)
}

/// Ask the update endpoint for a newer release; `None` when this is the newest.
#[tauri::command]
pub async fn update_check(
    app: AppHandle,
    pending: State<'_, PendingUpdate>,
) -> Result<Option<UpdateInfo>, ReverbError> {
    let update = app.updater().map_err(update_error)?.check().await.map_err(update_error)?;
    let info = update.as_ref().map(info_of);
    *pending.lock() = update.map(|update| Pending { update, package: None });
    Ok(info)
}

/// Download the release the last check found, and check it against the
/// updater key.
#[tauri::command]
pub async fn update_download(pending: State<'_, PendingUpdate>) -> Result<(), ReverbError> {
    let update = pending
        .lock()
        .as_ref()
        .map(|p| p.update.clone())
        .ok_or_else(|| ReverbError::Update("no update to download".into()))?;
    let package = update.download(|_, _| {}, || {}).await.map_err(update_error)?;
    if let Some(p) = pending.lock().as_mut().filter(|p| p.update.version == update.version) {
        p.package = Some(Arc::new(package));
    }
    Ok(())
}

/// Install the downloaded release over this one. The frontend relaunches
/// afterwards; on Windows the installer takes over and Reverb exits here.
/// After a failure the package stays downloaded, so it can be tried again.
#[tauri::command]
pub async fn update_install(pending: State<'_, PendingUpdate>) -> Result<(), ReverbError> {
    let (update, package) = pending
        .lock()
        .as_ref()
        .and_then(|p| Some((p.update.clone(), p.package.clone()?)))
        .ok_or_else(|| ReverbError::Update("no downloaded update to install".into()))?;
    let version = update.version.clone();
    // Blocking: it waits for the password prompt and the package manager.
    tauri::async_runtime::spawn_blocking(move || install(&update, &package))
        .await
        .map_err(|e| ReverbError::State(e.to_string()))?
        .inspect_err(|e| log::warn!("could not install update {version}: {e}"))
}

fn install(update: &Update, package: &[u8]) -> Result<(), ReverbError> {
    #[cfg(target_os = "linux")]
    if matches!(
        tauri::utils::platform::bundle_type(),
        Some(tauri::utils::config::BundleType::Rpm)
    ) {
        update.verify(package).map_err(update_error)?;
        return rpm::install(package);
    }
    update.install(package).map_err(update_error)
}

/// Installing an .rpm update: what the plugin does (`rpm -U` through
/// `pkexec`), plus `--nosignature`.
///
/// Fedora's RPM 6 refuses a package without an OpenPGP signature unless told
/// otherwise (`%_pkgverify_level all`, since Fedora's "Enforcing signature
/// checking by default" change), and Reverb's .rpm has none. With the plugin's plain `rpm -U`, every update on those systems
/// failed after the password prompt. Skipping rpm's signature check gives
/// nothing up: the package has just been checked against the updater key
/// ([`Update::verify`]), which is what proves it is a Reverb release. rpm
/// still checks the package's digests.
#[cfg(target_os = "linux")]
mod rpm {
    use std::process::Command;

    use crate::error::ReverbError;

    pub fn install(package: &[u8]) -> Result<(), ReverbError> {
        // A fresh directory only this user can write to, so nothing can swap
        // the package between writing it and rpm reading it as root.
        let dir = tempfile::Builder::new().prefix("reverb-update-").tempdir()?;
        let path = dir.path().join("reverb.rpm");
        std::fs::write(&path, package)?;
        let output = Command::new("pkexec")
            .args(["rpm", "-U", "--nosignature"])
            .arg(&path)
            .output()
            .map_err(|e| ReverbError::Update(format!("could not run pkexec: {e}")))?;
        if output.status.success() {
            Ok(())
        } else {
            Err(ReverbError::Update(failure(output.status.code(), &output.stderr)))
        }
    }

    /// What went wrong, from `pkexec rpm`'s exit code and rpm's complaint.
    pub(super) fn failure(code: Option<i32>, stderr: &[u8]) -> String {
        match code {
            Some(126) => "the password prompt was dismissed".into(),
            Some(127) => "not authorized to install the update".into(),
            _ => {
                let stderr = String::from_utf8_lossy(stderr);
                match (stderr.trim(), code) {
                    ("", Some(code)) => format!("rpm failed with exit code {code}"),
                    ("", None) => "rpm was stopped by a signal".into(),
                    (reason, _) => format!("rpm failed: {reason}"),
                }
            }
        }
    }
}

#[cfg(all(test, target_os = "linux"))]
mod tests {
    use super::rpm::failure;

    #[test]
    fn says_when_the_password_prompt_was_dismissed() {
        assert_eq!(failure(Some(126), b""), "the password prompt was dismissed");
    }

    #[test]
    fn says_when_pkexec_refused() {
        assert_eq!(failure(Some(127), b""), "not authorized to install the update");
    }

    #[test]
    fn passes_on_what_rpm_said() {
        assert_eq!(
            failure(Some(1), b"\tpackage reverb-0:1.5.0-1.x86_64 does not verify: no signature\n"),
            "rpm failed: package reverb-0:1.5.0-1.x86_64 does not verify: no signature"
        );
    }

    #[test]
    fn falls_back_to_the_exit_code() {
        assert_eq!(failure(Some(2), b"  \n"), "rpm failed with exit code 2");
        assert_eq!(failure(None, b""), "rpm was stopped by a signal");
    }
}
