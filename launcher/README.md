# PLAYDECK

Universal Windows x64 game library, installer and updater for the studio's games.

PLAYDECK uses a metadata-driven catalog in `games.json`. Every entry declares its title, description, platform, GitHub repository, release archive name, executable and required files. The same interface then provides the catalog, per-game detail page, install/update/play actions, a shared downloads view and launcher settings.

## Independent update channels

- **Game builds** are published by `.github/workflows/game-release.yml` as prereleases with tags beginning `game-`. PLAYDECK checks these game-only releases, verifies the archive size and SHA-256 digest, stages the files and swaps the installed game only after validation. A game update does not create or install a new launcher version.
- **PLAYDECK releases** are published by `.github/workflows/launcher-release.yml` as stable releases with `latest.yml` and the Windows installer. They are handled separately by `electron-updater`. Updating PLAYDECK does not remove games or their save data.

The launcher checks game versions at startup and every 15 minutes while it is open. It checks for launcher updates at startup and every 30 minutes. When a new version is found, PLAYDECK shows an in-app message and a Windows notification. The Updates page keeps game updates and launcher updates separate.

## Local development

Requires Node.js 22 or newer.

1. Open the `launcher` folder in a terminal.
2. Run `npm install`.
3. Run `npm start`.

Build a Windows x64 installer with `npm run dist`. The output is written to `launcher/release`.

## Game catalog

The first registered title is THE MOTEL. Its legacy installation folder and install metadata are preserved, so an existing installation made by the previous launcher can still be detected. New catalog entries install to a separate folder under the launcher's user data directory.

Each game repository publishes a GitHub Release containing its configured ZIP asset. PLAYDECK finds the newest matching game-channel release for that catalog entry.

## Security and compatibility

The renderer runs with context isolation, Node integration disabled and sandboxing enabled. Main-process file paths are derived from the validated catalog; arbitrary install paths and URLs are not accepted from the UI. Before installation, the launcher verifies the archive size and SHA-256 digest published by GitHub Releases. It installs into a staging directory and only swaps the current game folder after the archive has passed integrity and file checks.

The existing Electron application ID and installer filename are preserved so current installations and the download site remain compatible. The Windows installer is currently unsigned; Windows may show a SmartScreen reputation prompt.
