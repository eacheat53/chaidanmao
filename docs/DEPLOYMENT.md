# Deployment & Distribution

## Build Artifacts
- `npm run build` emits compiled engine code in `dist/`.
- `npm run package` packages the distribution into `dist.tar.gz` (suitable for uploading).

## Local Smoke Test
```bash
npm run deploy:local
```
Runs the compiled engine entry point to confirm a build is executable.

## Preparing a Release Folder
```bash
npm run deploy:prepare
```
Creates a `release/` directory containing the compiled bundle. Upload or archive this folder as needed.

> UI bundling can be integrated with Vite/React tooling if/when a full web client is added. The current deployment targets the engine and test harness.
