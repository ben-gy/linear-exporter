# Linear Exporter

> **Note**: This project, including this README, was built entirely by AI (Claude) using [Claude Code](https://claude.ai/claude-code).

An interactive CLI tool to export **all data** from a [Linear](https://linear.app) team. Exports issues, comments, attachments, projects, initiatives, documents, cycles, labels, users, and custom views to JSON and CSV formats.

## Features

- **Complete Data Export**: Export all entity types from your Linear team
- **Multiple Output Formats**: JSON (preserves relationships) and CSV (for spreadsheets)
- **Attachment Downloads**: Optionally download all file attachments
- **Interactive CLI**: Guided prompts for team selection and configuration
- **Resume Capability**: Interrupted exports can be resumed from where they left off
- **Rate Limit Handling**: Automatic backoff when approaching API limits
- **Retry Logic**: Automatic retries with exponential backoff for transient errors
- **Progress Indicators**: Real-time progress bars for each entity type
- **Secure Credential Storage**: API keys stored in OS keychain (not plaintext)

## Exported Data

| Entity | Description |
|--------|-------------|
| **Issues** | All issues with custom fields, labels, assignees, and relationships |
| **Comments** | Issue comments with user info and threading |
| **Attachments** | Attachment metadata + optional file downloads |
| **Projects** | Projects with milestones and status |
| **Initiatives** | Strategic initiatives |
| **Documents** | Project documents with full content |
| **Cycles** | Sprint/cycle data with history |
| **Labels** | All team labels |
| **Users** | Team members |
| **Custom Views** | Saved filters and views |

## Installation

```bash
# Clone the repository
git clone https://github.com/ben-gy/linear-exporter.git
cd linear-exporter

# Install dependencies
npm install

# Build
npm run build
```

## Usage

### Quick Start

```bash
# Run interactively (recommended)
npm run dev

# Or after building
npm start
```

The CLI will guide you through:
1. Entering your Linear API key (stored securely)
2. Selecting a team to export
3. Choosing which entities to export
4. Selecting output format (JSON, CSV, or both)

### CLI Commands

```bash
# Authentication
npm run dev auth login     # Store API key securely
npm run dev auth logout    # Remove stored credentials
npm run dev auth status    # Check authentication status

# Export
npm run dev export                          # Interactive export
npm run dev export --team ENG               # Export specific team by key
npm run dev export --team <team-id>         # Export by team ID
npm run dev export --output ./my-export     # Custom output directory
npm run dev export --format json            # JSON only
npm run dev export --format csv             # CSV only
npm run dev export --format both            # Both (default)
npm run dev export --resume                 # Resume interrupted export
npm run dev export --no-attachments         # Skip downloading files
```

### Getting a Linear API Key

1. Go to [Linear Settings → API](https://linear.app/settings/api)
2. Click "Create new API key"
3. Give it a name (e.g., "Linear Exporter")
4. Copy the key and paste it when prompted

## Output Structure

```
exports/2025-01-12_ENG/
├── manifest.json              # Export metadata
├── json/
│   ├── issues.json
│   ├── comments.json
│   ├── attachments.json
│   ├── projects.json
│   ├── initiatives.json
│   ├── documents.json
│   ├── cycles.json
│   ├── labels.json
│   ├── users.json
│   └── custom-views.json
├── csv/
│   ├── issues.csv
│   ├── comments.csv
│   └── ... (same entities)
└── attachments/
    └── ... (downloaded files)
```

### Manifest File

Each export includes a `manifest.json` with metadata:

```json
{
  "version": "1.0.0",
  "exportedAt": "2025-01-12T10:30:00Z",
  "team": {
    "id": "team_abc123",
    "name": "Engineering",
    "key": "ENG"
  },
  "exportedBy": {
    "id": "user_xyz",
    "name": "Ben Richardson",
    "email": "ben@example.com"
  },
  "entities": {
    "issues": { "count": 1234, "file": "json/issues.json" },
    "comments": { "count": 5678, "file": "json/comments.json" }
  },
  "duration": "5m 23s"
}
```

## Development

```bash
# Run in development mode
npm run dev

# Type checking
npm run typecheck

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Build for production
npm run build
```

## Architecture

```
src/
├── index.ts                 # CLI entry point
├── cli/
│   ├── commands/           # CLI commands (auth, export)
│   ├── prompts.ts          # Interactive prompts
│   └── progress.ts         # Progress bar display
├── api/
│   ├── client.ts           # Linear SDK wrapper
│   ├── pagination.ts       # Pagination helpers
│   └── rate-limiter.ts     # Rate limit handling
├── exporters/
│   ├── base-exporter.ts    # Abstract base class
│   └── *.ts                # Entity-specific exporters
├── writers/
│   ├── json-writer.ts      # JSON output
│   └── csv-writer.ts       # CSV output
├── storage/
│   ├── credentials.ts      # Secure API key storage
│   └── state.ts            # Export state for resume
├── utils/
│   └── retry.ts            # Retry logic with backoff
└── types/
    └── index.ts            # TypeScript types
```

## Error Handling

- **Rate Limits**: Automatically pauses when approaching Linear's rate limits (5,000 requests/hour)
- **Transient Errors**: Retries with exponential backoff (1s, 2s, 4s) for 5xx errors
- **Resume**: If an export is interrupted, run with `--resume` to continue

## Limitations

- Exports are team-scoped (one team at a time)
- Large teams with thousands of issues may take several minutes
- Attachment downloads require the files to be hosted on Linear's CDN

## Tech Stack

- **TypeScript** - Type safety
- **[@linear/sdk](https://www.npmjs.com/package/@linear/sdk)** - Official Linear SDK
- **[Commander](https://www.npmjs.com/package/commander)** - CLI framework
- **[@inquirer/prompts](https://www.npmjs.com/package/@inquirer/prompts)** - Interactive prompts
- **[keytar](https://www.npmjs.com/package/keytar)** - Secure credential storage
- **[Vitest](https://vitest.dev/)** - Testing framework

## License

MIT

---

## AI Attribution

This project was built entirely using AI assistance:

- **AI Model**: Claude (Anthropic)
- **Tool**: [Claude Code](https://claude.ai/claude-code)
- **Human Role**: Provided requirements, tested the tool, and provided feedback on bugs
- **AI Role**: Designed architecture, wrote all code, created tests, and wrote this README

The entire codebase, including:
- All TypeScript source files
- Test suite (48 tests)
- This README
- Project configuration

...was generated through conversational interaction with Claude.
