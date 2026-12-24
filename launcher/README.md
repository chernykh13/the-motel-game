# PLAYDECK

Universal Windows x64 game library, installer and updater for the studio's games.

PLAYDECK uses a metadata-driven catalog in `games.json`. Every entry declares its title, description, platform, GitHub repository, release archive name, executable and required files. The same interface then provides the catalog, per-game detail page, install/update/play actions, a shared downloads view and launcher settings. Adding another game does not require adding another game-specific screen.

## Local development

Requires Node.js 22 or newer.

1. Open the `launcher` folder in a terminal.
2. Run `npm install`.
3. Run `npm start`.

Build a Windows x64 installer with `npm run dist`. The output is written to `launcher/release`.

## Game catalog

The first registered title is THE MOTEL. Its legacy installation folder and install metadata are preserved, so an existing installation made by the previous launcher can still be detected. New catalog entries install to a separate folder under the launcher's user data directory.

Each game repository publishes a latest GitHub Release containing the configured ZIP asset. PLAYDECK verifies the asset size and SHA-256 digest before extracting it, checks the executable and required data files, and only swaps the installed folder after the staged files pass validation. Game update metadata is separate per title.

## Updates and security

The Electron updater keeps the existing application ID so installed launcher builds can receive PLAYDECK updates. The installer artifact keeps its existing filename for compatibility with the current download page.

The renderer runs with context isolation, Node integration disabled and sandboxing enabled. Main-process file paths are derived from the validated catalog; arbitrary install paths and URLs are not accepted from the UI. The download source is resolved from the configured GitHub repository's latest release.

The Windows installer is currently unsigned. Windows may show a SmartScreen reputation prompt because the project does not have a code-signing certificate.
