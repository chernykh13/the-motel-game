# THE MOTEL Launcher

Windows x64 desktop launcher for the public THE MOTEL repository.

It checks the newest public GitHub release, downloads the Windows game ZIP, installs it in the launcher's user data folder, compares the installed game build with the release's GAME_VERSION value, launches THE_MOTEL.exe, and checks for launcher updates using electron-updater.

Local development requires Node.js 22 or newer:
- Open the launcher folder in a terminal.
- Run npm install.
- Run npm start.

Build a Windows installer with npm install followed by npm run dist. The installer is written to launcher/release.

The release workflow .github/workflows/launcher-release.yml builds Godot and Electron and publishes both files to GitHub Releases. Each workflow run creates a newer launcher version using the workflow run number. The release description includes GAME_VERSION=<short-git-hash> from the latest commit that changed the godot folder. Launcher-only changes therefore do not force a full game reinstall.

The renderer runs with context isolation, Node integration disabled, and sandboxing enabled. Main-process file paths are fixed by the launcher; no arbitrary install paths or URLs are accepted from the UI. Before installation, the launcher verifies the archive size and SHA-256 digest published by GitHub Releases. It installs into a staging directory and only swaps the current game folder after the archive has passed integrity and file checks.

The Windows installer is currently unsigned. Windows may show a SmartScreen reputation prompt because the project does not have a code-signing certificate.
