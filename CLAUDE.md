# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is an H5P CLI toolkit for running, editing, and developing H5P content types. It consists of:

- A **CLI** (`h5p <command>`) for managing H5P libraries and content
- A **dev server** (`h5p server`) providing a web UI for creating/editing H5P content

## Commands

```bash
npm install          # Install dependencies (runs patch-package postinstall)
h5p help             # Show all available commands
h5p server [port]    # Start development server (default port 8080)
h5p core             # Install core H5P libraries (h5p-php-library, h5p-editor-php-library, h5p-math-display)
h5p setup <library>  # Setup a library and its dependencies
h5p list             # List available H5P libraries from the registry
h5p install <lib>    # Download and install a library with dependencies
h5p clone <lib>      # Clone library repos instead of downloading
h5p verify <lib>     # Verify library setup is complete
h5p export <lib> <folder>   # Export content as .h5p zip
h5p import <folder> <archive> # Import .h5p zip archive
```

## Architecture

```text
cli.js        # CLI entry point, parses argv and dispatches to logic.js
logic.js      # Core business logic: registry, dependency resolution, import/export
api.js        # Express server routes for the web UI (view, edit, dashboard)
server.js     # Express server setup
config.js     # Default configuration
configLoader.js  # Loads user config.js or defaults
assets/       # Templates, styles, scripts, language files, fonts
libraries/    # Installed H5P libraries (format: {machineName}-{major}.{minor}/)
content/      # H5P content folders, each with h5p.json and content.json
```

### Library Registry

Libraries are registered in a registry fetched from `https://raw.githubusercontent.com/h5p/h5p-registry/main/libraries.json`. The registry is cached at:

- Global: `~/.h5p-cli/libraryRegistry.json`
- Local: `./libraryRegistry.json` (created for unregistered local libraries)

### Dependency Computation

`computeDependencies(library, mode, version, folder)` resolves the full dependency tree for an H5P library. The `mode` is either:

- `'view'` - runtime dependencies
- `'edit'` - editor dependencies (includes view + editor-specific libs)

Dependencies are ordered by weight (how many other libs depend on them) to ensure correct load order.

### Content Structure

Each content folder in `content/` contains:

- `h5p.json` - metadata (title, mainLibrary, preloadedDependencies)
- `content.json` - the actual content data
- `sessions/` - user resume state for content (created when needed)

### File Patterns

Config `files.patterns.allowed` and `files.patterns.ignored` control which files are included in `.h5p` zip exports.

## Configuration

Create a `config.js` in the project root to override defaults. Key options:

- `port` - server port (default 8080)
- `folders.libraries` - where libs are installed (default `libraries`)
- `folders.temp` - temp directory (default `temp`)
- `urls.registry` - library registry URL
- `files.watch` - enable livereload in dev server
- `saveFreq` - autosave frequency in seconds

Environment variables:

- `H5P_SSH_CLONE` - use SSH for git clones
- `https_proxy` / `http_proxy` - proxy support for China mainland
