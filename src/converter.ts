export interface ConversionResult {
  success: boolean;
  output: string;
  error?: string;
}

export class MarkdownToXmlConverter {
  
  public convert(input: string): ConversionResult {
    try {
      if (!input || input.trim().length === 0) {
        return {
          success: false,
          output: '',
          error: 'Input is empty or contains only whitespace'
        };
      }

      const lines = input.split('\n');
      const sections = this.parseIntoSections(lines);
      const xmlOutput = this.sectionsToXml(sections);

      return {
        success: true,
        output: xmlOutput
      };
    } catch (error) {
      return {
        success: false,
        output: '',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  private parseIntoSections(lines: string[]): ParsedSections {
    const sections: ParsedSections = {
      instructions: [],
      constraints: [],
      context: [],
      examples: [],
      outputFormat: []
    };

    let currentSection: 'instructions' | 'constraints' | 'context' | 'examples' | 'outputFormat' = 'instructions';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line === '') {
        continue;
      }

      // Check for section headers
      const sectionType = this.identifySectionType(line);
      if (sectionType) {
        currentSection = sectionType;
        
        // For section headers, extract the content after the colon if present
        if (sectionType === 'context' || sectionType === 'examples' || sectionType === 'outputFormat') {
          const colonIndex = line.indexOf(':');
          if (colonIndex > -1 && colonIndex < line.length - 1) {
            const content = line.substring(colonIndex + 1).trim();
            if (content) {
              sections[sectionType].push(content);
            }
          }
        }
        
        // Don't add the "Requirements:" header itself to constraints
        if (sectionType === 'constraints' && 
           (line.toLowerCase().startsWith('requirements:') || 
            line.toLowerCase().startsWith('must:') || 
            line.toLowerCase().startsWith('should:'))) {
          // Skip adding the header, just switch the section
        }
        
        continue;
      }

      // Handle bullet points - only become constraints if in constraints section
      if (this.isBulletPoint(line)) {
        const cleanedLine = this.cleanBulletPoint(line);
        if (currentSection === 'constraints') {
          sections.constraints.push(cleanedLine);
        } else {
          // Keep bullet points in their current section context
          sections[currentSection].push(line);
        }
        continue;
      }

      // Add line to appropriate section
      sections[currentSection].push(line);
    }

    return sections;
  }

  private identifySectionType(line: string): 'constraints' | 'context' | 'examples' | 'outputFormat' | null {
    const lowerLine = line.toLowerCase();
    
    // Context patterns
    if (lowerLine.startsWith('context:') || 
        lowerLine.startsWith('background:') || 
        lowerLine.startsWith('setting:')) {
      return 'context';
    }
    
    // Example patterns
    if (lowerLine.startsWith('example:') || 
        lowerLine.startsWith('examples:') || 
        lowerLine.startsWith('sample:')) {
      return 'examples';
    }
    
    // Output format patterns
    if (lowerLine.startsWith('format:') || 
        lowerLine.startsWith('output:') || 
        lowerLine.startsWith('return:') || 
        lowerLine.startsWith('result:')) {
      return 'outputFormat';
    }
    
    // Constraint patterns
    if (lowerLine.startsWith('requirements:') || 
        lowerLine.startsWith('must:') || 
        lowerLine.startsWith('should:')) {
      return 'constraints';
    }
    
    return null;
  }

  private isBulletPoint(line: string): boolean {
    const trimmed = line.trim();
    return trimmed.startsWith('-') || 
           trimmed.startsWith('*') || 
           trimmed.startsWith('•') ||
           /^\d+\.\s/.test(trimmed); // numbered lists
  }

  private cleanBulletPoint(line: string): string {
    const trimmed = line.trim();
    
    // Remove bullet point markers
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')) {
      return trimmed.substring(2);
    }
    
    // Remove numbered list markers
    const numberedMatch = trimmed.match(/^\d+\.\s(.+)$/);
    if (numberedMatch) {
      return numberedMatch[1];
    }
    
    return trimmed;
  }

  private sectionsToXml(sections: ParsedSections): string {
    let xml = '<prompt>\n';
    
    // Instructions (main content)
    if (sections.instructions.length > 0) {
      xml += '  <instructions>\n';
      xml += this.formatSectionContent(sections.instructions, 4);
      xml += '  </instructions>\n';
    }
    
    // Context
    if (sections.context.length > 0) {
      xml += '  \n  <context>\n';
      xml += this.formatSectionContent(sections.context, 4);
      xml += '  </context>\n';
    }
    
    // Constraints
    if (sections.constraints.length > 0) {
      xml += '  \n  <constraints>\n';
      for (const constraint of sections.constraints) {
        xml += `    <constraint>${this.escapeXml(constraint)}</constraint>\n`;
      }
      xml += '  </constraints>\n';
    }
    
    // Examples
    if (sections.examples.length > 0) {
      xml += '  \n  <examples>\n';
      for (const example of sections.examples) {
        xml += `    <example>${this.escapeXml(example)}</example>\n`;
      }
      xml += '  </examples>\n';
    }
    
    // Output format
    if (sections.outputFormat.length > 0) {
      xml += '  \n  <output_format>\n';
      xml += this.formatSectionContent(sections.outputFormat, 4);
      xml += '  </output_format>\n';
    }
    
    xml += '</prompt>';
    return xml;
  }

  private formatSectionContent(lines: string[], indentSpaces: number): string {
    const indent = ' '.repeat(indentSpaces);
    return lines.map(line => `${indent}${this.escapeXml(line)}\n`).join('');
  }

  private escapeXml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}

interface ParsedSections {
  instructions: string[];
  constraints: string[];
  context: string[];
  examples: string[];
  outputFormat: string[];
}