# Change Log

All notable changes to the "Prompt Optimizer" extension will be documented in this file.

## [1.0.1] - 2025-08-01

### Fixed
- Removed unnecessary single quote escaping in XML output
- Single quotes (') now remain as-is instead of being converted to `&#39;`
- Improves readability of generated XML while maintaining proper XML validity
- Text like "Here's what I need" now stays readable instead of becoming "Here&#39;s what I need"

## [1.0.0] - 2025-08-01

### Added
- Initial release of Prompt Optimizer extension
- Core markdown to XML conversion functionality
- Smart section detection for instructions, constraints, context, examples, and output format
- Command palette integration: "Prompt Optimizer: Convert to XML"
- Keyboard shortcut support: `Ctrl+Shift+X` (Windows/Linux) / `Cmd+Shift+X` (Mac)
- Right-click context menu integration
- Text selection handling (selected text or entire document)
- XML escaping for special characters
- Status bar confirmation messages
- Comprehensive error handling and user feedback

### Technical Implementation
- TypeScript-based VS Code extension
- Modular architecture with separate converter logic
- Support for VS Code 1.60.0 and higher
- Proper packaging and distribution setup
- Debug configuration for development

### Conversion Features
- Automatic bullet point detection and conversion to constraints
- Context section identification (Context:, Background:, Setting:)
- Example section parsing (Example:, Examples:, Sample:)
- Output format detection (Format:, Output:, Return:, Result:)
- Requirements section handling (Requirements:, Must:, Should:)
- Fallback to instructions-only format for simple prompts