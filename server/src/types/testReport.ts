export interface TestResult {
  questionNumber: number;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation?: string | undefined;
  codeArea?: string | undefined;
}

export interface CodeAreaStats {
  codeArea: string;
  total: number;
  correct: number;
  incorrect: number;
  percentage: number;
}

export interface TestReport {
  id: string;
  testName: string;
  completedAt: number;
  duration: number; // in seconds
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  percentage: number;
  results: TestResult[];
  codeAreaStats: CodeAreaStats[];
}

export interface TestDatabase {
  tests: TestReport[];
}

export interface OngoingTest {
  id: string;
  testName: string;
  fileName: string;
  questions: any[];
  currentIndex: number;
  answers: Record<number, string>;
  startedAt: number;
  lastSavedAt: number;
}

export interface OngoingTestDatabase {
  ongoingTests: OngoingTest[];
}
