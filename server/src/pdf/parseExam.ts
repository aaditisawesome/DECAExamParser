import pdf from 'pdf-parse';

export type ExamChoice = {
  id: string; // 'A' | 'B' | 'C' | 'D'
  text: string;
};

export type ExamQuestion = {
  number: number;
  prompt: string;
  choices: ExamChoice[];
  correctChoiceId: string; // e.g., 'A'
  explanation?: string;
};

// Heuristic parser for DECA-style PDFs: questions section, answer key section, explanations section
export async function parseExamFromPdfBuffer(buffer: Buffer): Promise<ExamQuestion[]> {
  const data = await pdf(buffer);
  
  console.log(`PDF parsed: ${data.numpages} pages, ${data.text.length} characters`);
  const text = normalizeWhitespace(data.text);

  const sections = splitSections(text);

  const questionBlocks = extractQuestionBlocks(sections.questionsText);
  const { answers: answersMap, explanations: explanationsMap } = extractAnswersAndExplanations(
    sections.answersText,
    sections.explanationsText,
  );

  console.log(`Found ${questionBlocks.length} question blocks`);
  console.log(`Found ${answersMap.size} answers`);
  console.log(`Found ${explanationsMap.size} explanations`);

  const result: ExamQuestion[] = [];
  for (const qb of questionBlocks) {
    const correctChoiceId = answersMap.get(qb.number) || '';
    const item: ExamQuestion = {
      number: qb.number,
      prompt: qb.prompt.trim(),
      choices: qb.choices,
      correctChoiceId,
    };
    const expl = explanationsMap.get(qb.number);
    if (expl !== undefined) {
      item.explanation = expl;
    }
    result.push(item);
  }
  return result;
}

function normalizeWhitespace(input: string): string {
  return input.replace(/\r/g, '').replace(/\t/g, ' ').replace(/[\u00a0]/g, ' ').replace(/ +/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
}

type ExtractedSections = {
  questionsText: string;
  answersText: string;
  explanationsText: string;
};

type ExtractedAnswers = {
  answers: Map<number, string>;
  explanations: Map<number, string>;
};

function splitSections(text: string): ExtractedSections {
  const lines = text.split('\n');
  const offsets: number[] = new Array(lines.length).fill(0);
  let running = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? '';
    const len = typeof line === 'string' ? line.length : 0;
    offsets[i] = running;
    running += len + 1; // approximate newline length
  }

  const answerMatchers: Array<(trimmed: string, lower: string) => boolean> = [
    (_trimmed, lower) => lower === 'answer key',
    (_trimmed, lower) => lower === 'answer key:',
    (_trimmed, lower) => lower === 'answers',
    (_trimmed, lower) => lower === 'answers:',
    (_trimmed, lower) => lower === 'answer key -',
    (trimmed, lower) => /exam[-—]key/.test(lower) && trimmed.toLowerCase().includes('exam'),
  ];

  const explanationMatchers: Array<(trimmed: string, lower: string) => boolean> = [
    (_trimmed, lower) => lower === 'explanations',
    (_trimmed, lower) => lower === 'explanations:',
    (_trimmed, lower) => lower.startsWith('answer explanations'),
    (_trimmed, lower) => lower === 'rationales',
    (_trimmed, lower) => lower === 'rationales:',
  ];

  const answerLineIdx = findLineIndex(lines, answerMatchers);
  const explLineIdx = findLineIndex(lines, explanationMatchers);

  const answerIdx = answerLineIdx >= 0 && offsets[answerLineIdx] !== undefined ? offsets[answerLineIdx] : -1;
  const explIdx = explLineIdx >= 0 && offsets[explLineIdx] !== undefined ? offsets[explLineIdx] : -1;

  console.log(`Answer section found at index: ${answerIdx}`);
  console.log(`Explanations section found at index: ${explIdx}`);

  const questionsText = answerIdx >= 0 ? text.slice(0, answerIdx) : text;
  const afterAnswers = answerIdx >= 0 ? text.slice(answerIdx) : '';
  const answersText = explIdx >= 0 && answerIdx >= 0 ? text.slice(answerIdx, explIdx) : afterAnswers;
  const explanationsText = explIdx >= 0 ? text.slice(explIdx) : '';

  console.log(`Questions text length: ${questionsText.length}`);
  console.log(`Answers text length: ${answersText.length}`);
  console.log(`Explanations text length: ${explanationsText.length}`);

  return { questionsText, answersText, explanationsText };
}

function findLineIndex(lines: string[], matchers: Array<(trimmed: string, lower: string) => boolean>): number {
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    for (const matcher of matchers) {
      if (matcher(trimmed, lower)) {
        return i;
      }
    }
  }
  return -1;
}

function isPageHeader(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (/^test\s+\d{3,}/i.test(trimmed) && lower.includes('exam')) return true;
  if (lower.includes('cluster exam')) return true;
  if (lower.includes('code exam')) return true;
  return false;
}

function extractQuestionBlocks(questionsText: string): Array<{ number: number; prompt: string; choices: ExamChoice[] }> {
  const lines = questionsText.split('\n');
  const blocks: Array<{ number: number; prompt: string; choices: ExamChoice[] }> = [];
  let currentNumber: number | null = null;
  let promptLines: string[] = [];
  let choices: ExamChoice[] = [];
  let inChoices = false;

  // More flexible patterns for question detection
  const questionStartRe = /^(\d{1,3})\s*[).\-]\s*(.*)$/; // e.g., "12) text" or "12. text"
  const choiceRe = /^(A|B|C|D)[)\.\-]\s*(.*)$/i;
  
  console.log(`Processing ${lines.length} lines for questions`);

  const flush = () => {
    if (currentNumber != null && choices.length > 0) {
      blocks.push({
        number: currentNumber,
        prompt: promptLines.join(' ').trim(),
        choices,
      });
    }
    currentNumber = null;
    promptLines = [];
    choices = [];
    inChoices = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    if (!rawLine) continue;
    const line = rawLine.trim();
    if (!line) continue;
    if (isPageHeader(line)) continue;

    const qMatch = line.match(questionStartRe);
    if (qMatch) {
      // New question begins
      flush();
      currentNumber = Number(qMatch[1]);
      const rest = qMatch[2] || '';
      if (rest) promptLines.push(rest);
      inChoices = false;
      continue;
    }

    const cMatch = line.match(choiceRe);
    if (cMatch && currentNumber != null) {
      const id = (cMatch[1] ?? '').toString().toUpperCase();
      let text = (cMatch[2] ?? '').toString().trim();
      
      // Check if the choice text continues on the next line
      let j = i + 1;
      while (j < lines.length) {
        const nextLineRaw = lines[j];
        if (!nextLineRaw) break;
        const nextLine = nextLineRaw.trim();
        if (!nextLine) break;
        if (isPageHeader(nextLine)) break;
        
        // If next line starts with another choice or question, stop
        if (nextLine.match(choiceRe) || nextLine.match(questionStartRe)) break;
        
        // If next line looks like continuation of current choice, append it
        if (!nextLine.match(/^[A-D][).\-]/) && !nextLine.match(/^\d+[).\-]/)) {
          text += ' ' + nextLine;
          j++;
        } else {
          break;
        }
      }
      
      if (id && text) {
        choices.push({ id, text: text.trim() });
        inChoices = true;
      }
      continue;
    }

    if (currentNumber != null) {
      if (inChoices) {
        // We're in choices section, but this line doesn't match choice pattern
        // It might be continuation of the last choice
        if (choices.length > 0) {
          const lastChoice = choices[choices.length - 1];
          if (lastChoice) {
            lastChoice.text += ' ' + line;
          }
        }
      } else {
        // We're still in the prompt section
        promptLines.push(line);
      }
    }
  }
  flush();
  
  console.log(`Extracted ${blocks.length} complete question blocks`);
  return blocks;
}

function extractAnswersAndExplanations(
  answersText: string,
  explanationsText: string,
): ExtractedAnswers {
  const answers = new Map<number, string>();
  const explanations = new Map<number, string>();

  if (!answersText.trim()) {
    return { answers, explanations };
  }

  const lines = answersText.split('\n');
  const answerLineRe = /^(\d{1,3})\s*[).\-:]\s*([A-D])\b/i;
  const explanationStartRe = /^(\d{1,3})\s*[).:]\s+(.*)$/;

  let currentNumber: number | null = null;
  let buffer: string[] = [];

  const flush = () => {
    if (currentNumber != null && buffer.length > 0) {
      explanations.set(currentNumber, buffer.join(' ').trim());
    }
    currentNumber = null;
    buffer = [];
  };

  for (const raw of lines) {
    if (typeof raw !== 'string') continue;
    const line = raw.trim();
    if (!line) continue;
    if (isPageHeader(line)) continue;

    const answerMatch = line.match(answerLineRe);
    if (answerMatch && answerMatch[1] && answerMatch[2]) {
      flush();
      const num = Number(answerMatch[1]);
      answers.set(num, answerMatch[2].toUpperCase());
      currentNumber = num;

      if (answerMatch[0]) {
        const rest = line.slice(answerMatch[0].length).trim();
        if (rest.length > 0) {
          buffer.push(rest);
        }
      }
      continue;
    }

    const explanationStartMatch = line.match(explanationStartRe);
    if (explanationStartMatch && explanationStartMatch[1]) {
      flush();
      currentNumber = Number(explanationStartMatch[1]);
      const rest = explanationStartMatch[2] || '';
      if (rest) buffer.push(rest);
      continue;
    }

    if (currentNumber != null) {
      buffer.push(line);
    }
  }

  flush();

  if (explanations.size === 0 && explanationsText.trim()) {
    const map = new Map<number, string>();
    const lines = explanationsText.split('\n');
    const reStart = /^(\d{1,3})[).:]\s+(.*)$/;
    let current: number | null = null;
    let buf: string[] = [];

    const flushExpl = () => {
      if (current != null) {
        map.set(current, buf.join(' ').trim());
      }
      current = null;
      buf = [];
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      const m = line.match(reStart);
      if (m) {
        flushExpl();
        current = Number(m[1]);
        const rest = m[2] || '';
        if (rest) buf.push(rest);
      } else if (current != null) {
        buf.push(line);
      }
    }
    flushExpl();

    for (const [key, value] of map.entries()) {
      explanations.set(key, value);
    }
  }

  return { answers, explanations };
}


