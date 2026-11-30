# Changelog

All notable changes to this site are documented here.

## [Unreleased]

### Added
- Initial single-page portfolio: Works, About, Contact sections.
- `pi-workfeed` entry with status / version / license badges.
- `WrenShim` entry marked as in progress.
- ICP filing number in centered footer, linked to the MIIT filing system.
- Parameterized deploy script (credentials never stored in the repository).
- Bilingual UI (Chinese default, English toggle) with localStorage persistence.
- Contact address switched to the verified domain mailbox `dev@wrenxin.com`.

### Changed
- Deploy now archives the previous `index.html` outside webroot before publishing, so no `.bak` file is ever served.
- Badges kept at provider URLs: self-hosting the SVGs would copy provider trademarks into the repo and freeze live data into stale snapshots.

### Security
- Removed a publicly served backup file that exposed the pre-filing site name.
- nginx `server_tokens off` — version no longer appears in the `Server` response header.
