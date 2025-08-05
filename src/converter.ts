export interface ConversionResult {
  success: boolean;
  output: string;
  error?: string;
}

export class MarkdownToXmlConverter {
  private readonly DYNAMIC_SECTION_PATTERN = /^([A-Za-z][A-Za-z0-9\s]*):(.*)$/;
  
  private readonly KNOWN_SECTIONS: Record<string, string[]> = {
    'context': ['context:', 'background:', 'setting:'],
    'examples': ['example:', 'examples:', 'sample:'],
    'output_format': ['format:', 'output:', 'return:', 'result:'],
    'constraints': ['requirements:', 'must:', 'should:']
  };
  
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
      instructions: []
    };

    let currentSection: string = 'instructions';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line === '') {
        continue;
      }

      // Check for section headers
      const sectionType = this.identifySectionType(line);
      if (sectionType) {
        currentSection = sectionType;
        
        // Initialize section if it doesn't exist
        if (!sections[sectionType]) {
          sections[sectionType] = [];
        }
        
        // Extract content after colon if present (for all sections)
        const colonIndex = line.indexOf(':');
        if (colonIndex > -1 && colonIndex < line.length - 1) {
          const content = line.substring(colonIndex + 1).trim();
          if (content) {
            sections[sectionType].push(content);
          }
        }
        
        continue;
      }

      // Handle bullet points - only become constraints if in constraints section
      if (this.isBulletPoint(line)) {
        const cleanedLine = this.cleanBulletPoint(line);
        if (currentSection === 'constraints') {
          if (!sections.constraints) sections.constraints = [];
          sections.constraints.push(cleanedLine);
        } else {
          // Keep bullet points in their current section context
          if (!sections[currentSection]) sections[currentSection] = [];
          sections[currentSection].push(line);
        }
        continue;
      }

      // Add line to appropriate section
      if (!sections[currentSection]) sections[currentSection] = [];
      sections[currentSection].push(line);
    }

    return sections;
  }

  private identifySectionType(line: string): string | null {
    const lowerLine = line.toLowerCase();
    
    // Check known section patterns
    for (const [sectionName, patterns] of Object.entries(this.KNOWN_SECTIONS)) {
      for (const pattern of patterns) {
        if (lowerLine.startsWith(pattern)) {
          return sectionName === 'output_format' ? 'outputFormat' : sectionName;
        }
      }
    }
    
    // Check for dynamic section pattern
    const match = line.match(this.DYNAMIC_SECTION_PATTERN);
    if (match) {
      const sectionHeader = match[1].trim();
      return this.sanitizeTagName(sectionHeader);
    }
    
    return null;
  }
  
  private sanitizeTagName(name: string): string {
    // Convert to lowercase and replace spaces/special chars with underscores
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, ''); // Remove leading/trailing underscores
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
    
    // Define the order for known sections
    const sectionOrder = ['instructions', 'context', 'constraints', 'examples', 'outputFormat'];
    const processedSections = new Set<string>();
    
    // Process known sections in order
    for (const sectionKey of sectionOrder) {
      if (sections[sectionKey] && sections[sectionKey].length > 0) {
        xml += this.generateSectionXml(sectionKey, sections[sectionKey], processedSections.size > 0);
        processedSections.add(sectionKey);
      }
    }
    
    // Process dynamic sections (not in the predefined order)
    for (const [sectionKey, content] of Object.entries(sections)) {
      if (!processedSections.has(sectionKey) && content.length > 0) {
        xml += this.generateSectionXml(sectionKey, content, true);
      }
    }
    
    xml += '</prompt>';
    return xml;
  }
  
  private generateSectionXml(sectionKey: string, content: string[], addNewline: boolean): string {
    let xml = addNewline ? '  \n' : '';
    
    // Map internal keys to XML tag names
    const tagName = sectionKey === 'outputFormat' ? 'output_format' : sectionKey;
    
    // Special handling for constraints and examples (individual elements)
    if (sectionKey === 'constraints') {
      xml += '  <constraints>\n';
      for (const item of content) {
        xml += `    <constraint>${this.escapeXml(item)}</constraint>\n`;
      }
      xml += '  </constraints>\n';
    } else if (sectionKey === 'examples') {
      xml += '  <examples>\n';
      for (const item of content) {
        xml += `    <example>${this.escapeXml(item)}</example>\n`;
      }
      xml += '  </examples>\n';
    } else {
      // Regular sections
      xml += `  <${tagName}>\n`;
      xml += this.formatSectionContent(content, 4);
      xml += `  </${tagName}>\n`;
    }
    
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
  [key: string]: string[];
}