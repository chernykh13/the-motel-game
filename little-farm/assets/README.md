# Third-party art assets

LITTLE FARM uses selected low-poly 3D models by Quaternius, mirrored as GLB files in the public GitHub repository https://github.com/trebeljahr/quaternius-showcase.

The upstream repository's LICENSES.md identifies the source packs used here as CC0-1.0. The official Quaternius FAQ states that the assets are handmade and contain no AI-generated content. The full upstream pack-license table is preserved in Quaternius-LICENSES.md.

Selected packs:
- Buildings Pack / Ultimate Buildings Pack
- Ultimate Fantasy RTS (farm and windmill)
- Ultimate Animated Animal Pack (cow)
- Ultimate Crops Pack (four growth stages and harvest models for carrots, tomatoes, pumpkins and berries)
- Ultimate Nature Pack (trees, bushes, flowers and grass)

Assets are downloaded before Godot import by tools/download_assets.sh or tools/download_assets.ps1. The GLB files are excluded from Git to keep the repository lightweight. The packaged Windows game contains the models and works offline.
