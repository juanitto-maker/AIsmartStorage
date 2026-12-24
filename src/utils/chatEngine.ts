// ============================================================================
// Chat Engine - Intent parsing and response generation
// For Phase 1, this uses rule-based pattern matching
// Phase 2 will integrate SmolLM for AI-powered understanding
// ============================================================================

import type {
  ChatMessage,
  ParsedIntent,
  IntentType,
  OrganizationRule,
  FileType,
  ChatSuggestion,
  FileNode,
} from '../types';
import { generateId } from './helpers';

/** "where is my invoice?" is a search for "invoice" */
function searchTerm(captured: string | undefined): string {
  return (captured ?? '')
    .trim()
    .replace(/[?!.]+$/, '')
    .replace(/^(?:(?:for|all|any|some|my|the|a|an)\s+)+/, '')
    .trim();
}

/** How many names in a filtered tree contain the query (lower case) */
export function countMatches(nodes: FileNode[], query: string): number {
  return nodes.reduce(
    (total, node) =>
      total +
      (node.name.toLowerCase().includes(query) ? 1 : 0) +
      (node.children ? countMatches(node.children, query) : 0),
    0
  );
}

// Pattern matching rules for intent detection
const INTENT_PATTERNS: Array<{
  pattern: RegExp;
  intent: IntentType;
  extractors?: {
    rule?: (match: RegExpMatchArray) => OrganizationRule;
    fileType?: (match: RegExpMatchArray) => FileType;
    query?: (match: RegExpMatchArray) => string;
  };
}> = [
  // "How do I ...?" is a question about the app: show the help card rather
  // than treating the rest of the sentence as a command
  {
    pattern: /\bhow\s+(do|can|would|should)\s+(i|you|we)\b/i,
    intent: 'help',
  },

  // Organize intents (British spellings included)
  {
    pattern: /\b(organi[sz]e|sort|arrange|group|categori[sz]e)\b.*\b(by\s+)?(type|file\s*type|category)/i,
    intent: 'organize',
    extractors: { rule: () => 'byType' },
  },
  {
    pattern: /\b(organi[sz]e|sort|arrange|group)\b.*\b(by\s+)?(date|time|when|year|month)/i,
    intent: 'organize',
    extractors: { rule: () => 'byDate' },
  },
  {
    pattern: /\b(organi[sz]e|sort|arrange|group)\b.*\b(by\s+)?(size|big|small|large)/i,
    intent: 'organize',
    extractors: { rule: () => 'bySize' },
  },
  {
    pattern: /\b(organi[sz]e|sort|arrange|group)\b.*\b(by\s+)?(extension|ext)/i,
    intent: 'organize',
    extractors: { rule: () => 'byExtension' },
  },
  {
    pattern: /\b(organi[sz]e|sort|clean\s*up|tidy|arrange)\b/i,
    intent: 'organize',
  },

  // Search intents
  {
    pattern: /\b(find|search|look\s*for|where\s*(is|are)|locate)\b\s*(all\s+)?(the\s+)?(.+)/i,
    intent: 'search',
    extractors: { query: (m) => searchTerm(m[5]) },
  },
  {
    pattern: /\b(show\s*me|list)\b\s*(all\s+)?(the\s+)?(.+)/i,
    intent: 'search',
    extractors: { query: (m) => searchTerm(m[4]) },
  },

  // Analyze intents
  {
    pattern: /\b(what('s|\s+is)\s+(taking|using)\s+(up\s+)?(space|storage|room))/i,
    intent: 'analyze',
  },
  {
    pattern: /\b(analy[sz]e|analysis|statistics|stats|summary|overview)\b/i,
    intent: 'analyze',
  },
  {
    pattern: /\b(how\s+(much|many)|size|space|storage)\b/i,
    intent: 'analyze',
  },

  // Undo intents
  {
    pattern: /\b(undo|revert|rollback|go\s*back|restore)\b/i,
    intent: 'undo',
  },

  // Preview intents (more specific to avoid matching "show me X" which is search)
  {
    pattern: /\b(preview|what\s+would|how\s+would|simulate)\b/i,
    intent: 'preview',
  },

  // Apply/confirm intents
  {
    pattern: /\b(yes|apply|confirm|do\s+it|go\s+ahead|proceed|ok|okay|sure)\b/i,
    intent: 'apply',
  },

  // Cancel intents
  {
    pattern: /\b(no|cancel|stop|never\s*mind|forget\s*it|don't|abort)\b/i,
    intent: 'cancel',
  },

  // Help intents
  {
    pattern: /\b(help|what\s+can\s+you|how\s+do\s+(i|you)|commands?|options?|features?)\b/i,
    intent: 'help',
  },
];

// File type detection in queries
const FILE_TYPE_PATTERNS: Array<{ pattern: RegExp; type: FileType }> = [
  { pattern: /\b(image|images|photo|photos|picture|pictures|jpg|jpeg|png|gif)\b/i, type: 'image' },
  { pattern: /\b(video|videos|movie|movies|mp4|mov|avi)\b/i, type: 'video' },
  { pattern: /\b(audio|music|song|songs|mp3|wav|flac)\b/i, type: 'audio' },
  { pattern: /\b(document|documents|doc|docx|word)\b/i, type: 'document' },
  { pattern: /\b(pdf|pdfs)\b/i, type: 'pdf' },
  { pattern: /\b(spreadsheet|spreadsheets|excel|xlsx|xls|csv)\b/i, type: 'spreadsheet' },
  { pattern: /\b(presentation|presentations|powerpoint|pptx|ppt|slides)\b/i, type: 'presentation' },
  { pattern: /\b(archive|archives|zip|rar|compressed)\b/i, type: 'archive' },
  { pattern: /\b(code|source|script|program|js|ts|py|java)\b/i, type: 'code' },
];

/**
 * Parse user message to extract intent
 */
export function parseIntent(message: string): ParsedIntent {
  const normalizedMessage = message.toLowerCase().trim();

  // Try to match against patterns
  for (const rule of INTENT_PATTERNS) {
    const match = normalizedMessage.match(rule.pattern);
    if (match) {
      const intent: ParsedIntent = {
        type: rule.intent,
        confidence: 0.8,
        entities: {},
        rawText: message,
      };

      // Extract entities using extractors
      if (rule.extractors) {
        if (rule.extractors.rule) {
          intent.entities.rule = rule.extractors.rule(match);
        }
        if (rule.extractors.query) {
          intent.entities.query = rule.extractors.query(match);
        }
      }

      // Try to detect file type in the message
      for (const ftPattern of FILE_TYPE_PATTERNS) {
        if (ftPattern.pattern.test(normalizedMessage)) {
          intent.entities.fileType = ftPattern.type;
          break;
        }
      }

      return intent;
    }
  }

  // Unknown intent
  return {
    type: 'unknown',
    confidence: 0.2,
    entities: {},
    rawText: message,
  };
}

/**
 * Generate response based on intent
 */
export function generateResponse(intent: ParsedIntent): string {
  switch (intent.type) {
    case 'organize':
      return generateOrganizeResponse(intent);
    case 'search':
      return generateSearchResponse(intent);
    case 'analyze':
      return generateAnalyzeResponse();
    case 'undo':
      return "There's nothing to undo: this app never moves files.";
    case 'preview':
      return "I'll show you a preview of the proposed changes. Which organization rule would you like to try? (by type, date, or size)";
    case 'apply':
      return "Moving files is not built yet, so nothing on your device changes.";
    case 'cancel':
      return "No problem, I've cancelled the operation. What else can I help you with?";
    case 'help':
      return getHelpCard('help');
    case 'unknown':
    default:
      return getHelpCard('unknown');
  }
}

function generateOrganizeResponse(intent: ParsedIntent): string {
  const rule = intent.entities.rule || 'byType';

  const ruleDescriptions: Record<OrganizationRule, string> = {
    byType: "by file type (Documents, Images, Videos, etc.)",
    byDate: "by date (Year/Month folders)",
    bySize: "by size (Small, Medium, Large)",
    byExtension: "by file extension",
    flatten: "into a flat structure",
    custom: "using custom rules",
  };

  return `Here is a preview of your files organized ${ruleDescriptions[rule]}. Nothing is moved.`;
}

function generateSearchResponse(intent: ParsedIntent): string {
  const query = intent.entities.query || 'files';
  const fileType = intent.entities.fileType;

  if (fileType) {
    return `Searching for ${fileType} files matching "${query}"...`;
  }

  return `Searching for "${query}"...`;
}

function generateAnalyzeResponse(): string {
  return "I'll analyze your storage usage and show you what's taking up the most space.";
}

/**
 * The fixed help card, shown for "help" and for anything the app does not
 * understand. It lists only commands that work and never involves the model.
 */
export function getHelpCard(reason: 'help' | 'unknown' = 'help'): string {
  const heading =
    reason === 'unknown'
      ? "**I didn't understand that.** Here is what I can do:"
      : '**Here is what I can do:**';

  return `${heading}

- **organize by type** (or by date, size, extension): preview a new folder structure
- **find invoice**: search file names for a word
- **what's taking up space?**: storage summary
- **cancel**: close the preview
- **help**: show this list

I only preview: I can't move, rename or delete files.`;
}

/**
 * Create a chat message
 */
export function createMessage(
  role: 'user' | 'assistant',
  content: string,
  intent?: ParsedIntent
): ChatMessage {
  return {
    id: generateId(),
    role,
    content,
    timestamp: new Date(),
    intent,
  };
}

/**
 * Get suggested prompts based on context
 */
export function getSuggestions(): ChatSuggestion[] {
  return [
    {
      id: '1',
      text: 'Organize by file type',
      intent: 'organize',
      icon: '📁',
    },
    {
      id: '2',
      text: 'Sort by date',
      intent: 'organize',
      icon: '📅',
    },
    {
      id: '3',
      text: 'Find screenshot',
      intent: 'search',
      icon: '🔍',
    },
    {
      id: '4',
      text: "What's taking up space?",
      intent: 'analyze',
      icon: '📊',
    },
  ];
}

/**
 * Get welcome message
 */
export function getWelcomeMessage(): ChatMessage {
  return createMessage(
    'assistant',
    `Welcome to Smart Storage AI, a file organizer **prototype**.

I can preview a new folder structure, search file names and summarize your storage. I don't move, rename or delete anything.

**Try:**
- "organize by type"
- "find screenshot"
- "what's taking up space?"

Type "help" to see the commands.`
  );
}
