# Contributing to Prompt Optimizer

Welcome to the Prompt Optimizer VS Code extension! This guide will help you understand the codebase, set up your development environment, and contribute effectively.

## Table of Contents

- [Quick Start](#quick-start)
- [Architecture Overview](#architecture-overview)
- [Code Organization](#code-organization)
- [Conversion Logic Deep Dive](#conversion-logic-deep-dive)
- [Development Workflow](#development-workflow)
- [VS Code Extension Concepts](#vs-code-extension-concepts)
- [Testing Strategy](#testing-strategy)
- [Contributing Guidelines](#contributing-guidelines)

## Quick Start

### Prerequisites
- Node.js 16.x or higher
- VS Code 1.60.0 or higher
- Basic understanding of TypeScript and VS Code extensions

### Setup
```bash
# Clone and navigate to the project
cd md2xml

# Install dependencies
npm install

# Compile TypeScript
npm run compile

# Launch development environment
# Press F5 in VS Code or run:
code . && # Open in VS Code, then press F5
```

### First Run
1. Press `F5` to launch Extension Development Host
2. Open any text file in the new window
3. Test the extension:
   - `Ctrl+Shift+P` → "Prompt Optimizer: Convert to XML"
   - Or use `Ctrl+Shift+X` keyboard shortcut
   - Or right-click → "Convert to XML"

## Architecture Overview

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   VS Code UI    │───▶│   extension.ts   │───▶│   converter.ts  │
│                 │    │                  │    │                 │
│ • Command       │    │ • Command reg.   │    │ • Parse markdown│
│ • Keyboard      │    │ • Text selection │    │ • Generate XML  │
│ • Context menu  │    │ • Error handling │    │ • Section logic │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### Data Flow
1. **User Action**: Command palette, keyboard shortcut, or context menu
2. **Text Selection**: Get selected text or entire document
3. **Conversion**: Parse markdown sections and generate XML
4. **Replacement**: Replace original text with converted XML
5. **Feedback**: Show success/error message to user

## Code Organization

### `package.json`
Extension manifest containing:
- **Commands**: `promptOptimizer.convertToXml`
- **Keybindings**: `Ctrl+Shift+X` / `Cmd+Shift+X`
- **Menus**: Command palette and editor context menu
- **Dependencies**: VS Code API, TypeScript, ESLint

### `src/extension.ts` (Main Entry Point)
```typescript
// Key functions:
activate(context)     // Extension activation
deactivate()         // Cleanup
getTextToConvert()   // Handle text selection logic
```

**Responsibilities:**
- Register commands and event handlers
- Handle VS Code API interactions
- Manage text selection (selected vs. entire document)
- Provide user feedback (success/error messages)
- Preserve cursor position after conversion

### `src/converter.ts` (Core Logic)
```typescript
// Key classes and methods:
MarkdownToXmlConverter.convert()      // Main conversion entry point
parseIntoSections()                   // Parse markdown into sections
identifySectionType()                 // Detect section headers
sectionsToXml()                       // Generate XML output
```

**Responsibilities:**
- Parse markdown text into structured sections
- Apply conversion rules based on content patterns
- Generate properly formatted XML with escaping
- Handle edge cases and error conditions

## Conversion Logic Deep Dive

### Section Detection Algorithm

The converter identifies content sections using pattern matching:

```typescript
// Pattern examples:
"Context: Q3 2024 data"        → <context>
"- Must handle errors"         → <constraint>
"Example: func() → result"     → <example>
"Format: Return JSON"          → <output_format>
"Create a function..."         → <instructions> (default)
```

### Processing Flow

1. **Line Splitting**: Split input into individual lines
2. **Section Identification**: Scan each line for section markers
3. **Content Categorization**: Group lines by section type
4. **XML Generation**: Convert sections to structured XML
5. **Escaping**: Handle special characters (`&`, `<`, `>`, `"`, `'`)

### Conversion Rules

| Input Pattern | Detection Logic | XML Output |
|---------------|----------------|------------|
| Main content | Default section | `<instructions>` |
| `- `, `* `, `•` | `isBulletPoint()` | `<constraint>` in `<constraints>` |
| `Context:`, `Background:` | `identifySectionType()` | `<context>` |
| `Example:`, `Sample:` | `identifySectionType()` | `<example>` in `<examples>` |
| `Format:`, `Output:` | `identifySectionType()` | `<output_format>` |

### Example Walkthrough

**Input:**
```markdown
Create a CSV parser
- Handle missing values
- Return DataFrame

Example: parse_csv("data.csv")
Format: Return working code
```

**Processing:**
1. Line 1: "Create a CSV parser" → instructions
2. Line 2: "- Handle missing values" → constraint (bullet detected)
3. Line 3: "- Return DataFrame" → constraint (bullet detected)
4. Line 5: "Example: parse_csv..." → example (header detected, content extracted)
5. Line 6: "Format: Return working code" → output_format (header detected)

**Output:**
```xml
<prompt>
  <instructions>
    Create a CSV parser
  </instructions>
  
  <constraints>
    <constraint>Handle missing values</constraint>
    <constraint>Return DataFrame</constraint>
  </constraints>
  
  <examples>
    <example>parse_csv("data.csv")</example>
  </examples>
  
  <output_format>
    Return working code
  </output_format>
</prompt>
```

## Development Workflow

### Development Commands
```bash
# Watch mode (auto-compile on changes)
npm run watch

# Compile once
npm run compile

# Lint code
npm run lint

# Package for distribution
npm run package
```

### Debugging
1. **Set Breakpoints**: Place breakpoints in TypeScript files
2. **Launch Debug**: Press `F5` or use Debug panel
3. **Test in Extension Host**: Use the new VS Code window
4. **Console Logging**: Use `console.log()` - output appears in Debug Console

### Testing Changes
1. Make code changes
2. Run `npm run compile` (or use watch mode)
3. Reload Extension Development Host (`Ctrl+R` / `Cmd+R`)
4. Test the updated functionality

### Common Development Tasks

**Adding New Section Types:**
1. Update `identifySectionType()` with new patterns
2. Add new section to `ParsedSections` interface
3. Update `sectionsToXml()` to handle new section
4. Test with sample inputs

**Modifying Keybindings:**
1. Update `package.json` → `contributes.keybindings`
2. Recompile and reload extension
3. Test new keyboard shortcuts

**Adding Error Handling:**
1. Identify error conditions in `converter.ts`
2. Return appropriate `ConversionResult` with error
3. Handle error in `extension.ts` with user feedback

## VS Code Extension Concepts

### Extension Lifecycle
- **Activation**: Extension loads when command is first used
- **Commands**: Registered functions that can be invoked
- **Disposal**: Clean up resources when extension deactivates

### Key APIs Used
```typescript
// Command registration
vscode.commands.registerCommand(id, handler)

// Text editor manipulation
editor.edit(editBuilder => { ... })
editor.selection  // Get/set cursor position

// User interface
vscode.window.showInformationMessage()
vscode.window.showErrorMessage()
vscode.window.activeTextEditor
```

### Contribution Points
- **Commands**: Define available commands
- **Keybindings**: Map keyboard shortcuts to commands
- **Menus**: Add items to context menus and command palette

## Testing Strategy

### Manual Testing
Use the provided test cases in the original specification:

1. **Python CSV Example**: Tests constraints, examples, output_format
2. **Sales Analysis Example**: Tests context, constraints parsing
3. **React Debug Example**: Tests simple instructions formatting

### Testing Checklist
- [ ] Command palette activation
- [ ] Keyboard shortcut (`Ctrl+Shift+X`)
- [ ] Right-click context menu
- [ ] Selected text conversion
- [ ] Entire document conversion
- [ ] Empty selection handling
- [ ] Error message display
- [ ] Success confirmation
- [ ] Cursor position preservation
- [ ] XML character escaping

### Edge Cases to Test
- Empty document
- No text selection
- Malformed markdown
- Very long content
- Special characters (`<`, `>`, `&`, quotes)
- Mixed section types
- Bullet points in different sections

### Automated Testing (Future)
Consider adding:
- Unit tests for converter logic
- Integration tests for VS Code commands
- Regression tests for conversion examples

## Contributing Guidelines

### Code Style
- Follow existing TypeScript conventions
- Use meaningful variable and function names
- Add JSDoc comments for public methods
- Maintain consistent indentation (2 spaces)

### Pull Request Process
1. **Fork** the repository
2. **Create** feature branch (`feature/description`)
3. **Make** changes with proper testing
4. **Update** documentation if needed
5. **Submit** PR with clear description

### Issue Reporting
When reporting bugs, include:
- VS Code version
- Extension version
- Steps to reproduce
- Expected vs. actual behavior
- Sample input that causes the issue

### Feature Requests
For new features, provide:
- Use case description
- Proposed behavior
- Example inputs/outputs
- Implementation considerations

### Commit Message Format
```
type(scope): brief description

More detailed explanation if needed.
- List any breaking changes
- Reference issues: closes #123
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

## Troubleshooting

### Common Issues

**Extension Not Loading:**
- Check VS Code version compatibility (≥1.60.0)
- Verify TypeScript compilation succeeded
- Look for errors in Developer Tools Console

**Commands Not Working:**
- Ensure extension is activated (try command palette first)
- Check keybinding conflicts in VS Code settings
- Verify text editor has focus

**Conversion Errors:**
- Test with simple input first
- Check console for detailed error messages
- Verify input contains actual text content

**Development Issues:**
- Use `npm run watch` for auto-compilation
- Reload Extension Development Host after changes
- Check Debug Console for runtime errors

## Resources

- [VS Code Extension API](https://code.visualstudio.com/api)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [VS Code Extension Guidelines](https://code.visualstudio.com/api/references/extension-guidelines)
- [Extension Publishing](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)

Happy coding! 🚀