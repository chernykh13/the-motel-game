# THE MOTEL — launcher and distribution

## Public download flow

- launcher-site/ is the public Russian-language download page.
- launcher/ is the Windows x64 desktop launcher.
- GitHub Releases host the launcher installer and the Windows game archive.
- Render serves the static download site from feat/launcher-platform.

## Release automation

.github/workflows/launcher-release.yml runs on launcher or Godot changes on feat/launcher-platform. It validates the Godot project, exports the Windows game, packages the Electron launcher, and publishes a release.

The launcher build number uses the workflow run number so each published build has a monotonically increasing app version. The game version is the short commit hash of the most recent commit that changed files under godot/. Launcher-only changes therefore update the launcher without requiring users to redownload the game.

## Update behavior

- Launcher self-updates use electron-updater and the GitHub Releases latest.yml channel file.
- Game updates compare the installed gameVersion with the GAME_VERSION= value in the latest release description.
- Game downloads are staged and validated before replacing the old installation folder.
- The previous game folder is restored if the staged installation cannot be moved into place.
- Game saves are not deleted by the updater; future save data should remain outside the game installation folder.

## First release checklist

- Confirm the release workflow succeeds.
- Confirm the launcher installer, latest.yml, a blockmap, and the Windows game archive are uploaded.
- Confirm the Render static site is serving the latest release download URL.
- Install the launcher on a clean Windows x64 machine and test install, launch, game update, and launcher self-update.

## Known limitations

- The Windows launcher is unsigned. A code-signing certificate is not configured.
- The current game is a technical 3D greybox prototype, not a finished horror game.
- GitHub Releases and the public repository are the current update source; no private backend or account system is required.
