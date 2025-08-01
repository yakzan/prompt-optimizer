import * as vscode from 'vscode';
import { MarkdownToXmlConverter } from './converter';

export function activate(context: vscode.ExtensionContext) {
  console.log('Prompt Optimizer extension is now active');

  const converter = new MarkdownToXmlConverter();

  // Register the conversion command
  const disposable = vscode.commands.registerCommand('promptOptimizer.convertToXml', async () => {
    const editor = vscode.window.activeTextEditor;
    
    if (!editor) {
      vscode.window.showErrorMessage('No active text editor found');
      return;
    }

    try {
      // Get the text to convert
      const { text, range } = getTextToConvert(editor);
      
      if (!text || text.trim().length === 0) {
        vscode.window.showWarningMessage('No text selected or document is empty');
        return;
      }

      // Convert the text
      const result = converter.convert(text);
      
      if (!result.success) {
        vscode.window.showErrorMessage(`Conversion failed: ${result.error}`);
        return;
      }

      // Replace the text in the editor
      await editor.edit(editBuilder => {
        editBuilder.replace(range, result.output);
      });

      // Preserve cursor position (place it at the end of the converted text)
      const newPosition = range.start.translate(result.output.split('\n').length - 1, 0);
      editor.selection = new vscode.Selection(newPosition, newPosition);

      // Show success message
      vscode.window.showInformationMessage('Successfully converted markdown to XML format');
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      vscode.window.showErrorMessage(`Failed to convert text: ${errorMessage}`);
    }
  });

  context.subscriptions.push(disposable);
}

function getTextToConvert(editor: vscode.TextEditor): { text: string; range: vscode.Range } {
  const selection = editor.selection;
  
  // If there's a selection, use that
  if (!selection.isEmpty) {
    return {
      text: editor.document.getText(selection),
      range: selection
    };
  }
  
  // Otherwise, use the entire document
  const firstLine = editor.document.lineAt(0);
  const lastLine = editor.document.lineAt(editor.document.lineCount - 1);
  const entireRange = new vscode.Range(
    firstLine.range.start,
    lastLine.range.end
  );
  
  return {
    text: editor.document.getText(entireRange),
    range: entireRange
  };
}

export function deactivate() {
  console.log('Prompt Optimizer extension has been deactivated');
}