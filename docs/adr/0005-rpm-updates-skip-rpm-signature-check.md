---
status: accepted
---

# Reverb installs .rpm updates itself, without rpm's signature check

The updater plugin installs an .rpm update with `pkexec rpm -U`, and Reverb's .rpm has no OpenPGP signature. Fedora's RPM 6 refuses such a package unless told otherwise (`%_pkgverify_level all`, since its [Enforcing signature checking by default](https://fedoraproject.org/wiki/Changes/Enforcing_signature_checking_by_default) change), so on those systems every in-app update failed after the password prompt, with `package … does not verify: no signature`. The plugin offers no way to change that command, so Reverb drives the update itself (`src-tauri/src/commands/update.rs`): the plugin still finds, downloads and checks the release against the updater key, and for an .rpm install Reverb runs `pkexec rpm -U --nosignature` instead. Skipping rpm's check gives nothing up, because the updater key check that comes before it is what proves the package is a Reverb release; rpm still checks the package's digests. Signing the .rpm with a GPG key was the alternative, but rpm only trusts keys imported into its database, so every listener would have had to import Reverb's key by hand before an update could install, and the release would have needed a second signing key to keep safe.

## Consequences

An install still on a release from before this change runs the plugin's plain `rpm -U` and cannot update itself on RPM 6. It has to install one release by hand (`sudo dnf install ./Reverb-<version>-1.x86_64.rpm`), and updates in the app from then on. The plugin's fallbacks after a failed `pkexec` (a zenity or kdialog password prompt, then `sudo`) are gone for .rpm installs: the update fails with the reason instead, and can be tried again. If the plugin ever lets an app pass its own arguments to `rpm`, or stops depending on rpm's signature check, the .rpm path can go back to the plugin's install.
