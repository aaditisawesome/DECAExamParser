import fs from 'fs';
import path from 'path';
import { TestReport, TestDatabase, TestResult, CodeAreaStats, OngoingTest, OngoingTestDatabase } from '../types/testReport';

const DB_FILE = path.join(__dirname, '../../data/testResults.json');
const ONGOING_DB_FILE = path.join(__dirname, '../../data/ongoingTests.json');

// Ensure data directory exists
const dataDir = path.dirname(DB_FILE);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize database if it doesn't exist
if (!fs.existsSync(DB_FILE)) {
  const initialDb: TestDatabase = { tests: [] };
  fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2));
}

// Initialize ongoing tests database if it doesn't exist
if (!fs.existsSync(ONGOING_DB_FILE)) {
  const initialDb: OngoingTestDatabase = { ongoingTests: [] };
  fs.writeFileSync(ONGOING_DB_FILE, JSON.stringify(initialDb, null, 2));
}

function readDatabase(): TestDatabase {
  try {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading database:', error);
    return { tests: [] };
  }
}

function writeDatabase(db: TestDatabase): void {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  } catch (error) {
    console.error('Error writing database:', error);
    throw new Error('Failed to save test results');
  }
}

export function saveTestReport(report: TestReport): void {
  const db = readDatabase();
  db.tests.push(report);
  writeDatabase(db);
}

export function getAllTestReports(): TestReport[] {
  const db = readDatabase();
  return db.tests.sort((a, b) => b.completedAt - a.completedAt); // Most recent first
}

export function getTestReport(id: string): TestReport | null {
  const db = readDatabase();
  return db.tests.find(test => test.id === id) || null;
}

export function deleteTestReport(id: string): boolean {
  const db = readDatabase();
  const initialLength = db.tests.length;
  db.tests = db.tests.filter(test => test.id !== id);
  
  if (db.tests.length < initialLength) {
    writeDatabase(db);
    return true;
  }
  return false;
}

export function generateTestReport(
  testName: string,
  questions: any[],
  answers: Record<number, string>,
  startedAt: number,
  endedAt: number
): TestReport {
  const results: TestResult[] = [];
  const codeAreaMap = new Map<string, { total: number; correct: number }>();

  questions.forEach(question => {
    const userAnswer = answers[question.number];
    const isCorrect = userAnswer === question.correctChoiceId;
    
    // Extract code area from explanation
    let codeArea: string | undefined;
    if (question.explanation) {
      const sourceMatch = question.explanation.match(/SOURCE:\s*([A-Z]+):\d+/);
      if (sourceMatch) {
        codeArea = sourceMatch[1];
      }
    }

    results.push({
      questionNumber: question.number,
      userAnswer: userAnswer || '',
      correctAnswer: question.correctChoiceId,
      isCorrect,
      explanation: question.explanation || undefined,
      codeArea: codeArea || undefined
    });

    // Update code area stats
    if (codeArea) {
      const current = codeAreaMap.get(codeArea) || { total: 0, correct: 0 };
      current.total++;
      if (isCorrect) current.correct++;
      codeAreaMap.set(codeArea, current);
    }
  });

  // Generate code area statistics
  const codeAreaStats: CodeAreaStats[] = Array.from(codeAreaMap.entries()).map(([codeArea, stats]) => ({
    codeArea,
    total: stats.total,
    correct: stats.correct,
    incorrect: stats.total - stats.correct,
    percentage: Math.round((stats.correct / stats.total) * 100)
  }));

  const correctAnswers = results.filter(r => r.isCorrect).length;
  const incorrectAnswers = results.length - correctAnswers;

  return {
    id: `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    testName,
    completedAt: endedAt,
    duration: Math.floor((endedAt - startedAt) / 1000),
    totalQuestions: questions.length,
    correctAnswers,
    incorrectAnswers,
    percentage: Math.round((correctAnswers / questions.length) * 100),
    results,
    codeAreaStats
  };
}

// Ongoing test database functions
function readOngoingDatabase(): OngoingTestDatabase {
  try {
    const data = fs.readFileSync(ONGOING_DB_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading ongoing tests database:', error);
    return { ongoingTests: [] };
  }
}

function writeOngoingDatabase(db: OngoingTestDatabase): void {
  try {
    fs.writeFileSync(ONGOING_DB_FILE, JSON.stringify(db, null, 2));
  } catch (error) {
    console.error('Error writing ongoing tests database:', error);
    throw new Error('Failed to save ongoing test');
  }
}

export function saveOngoingTest(test: OngoingTest): void {
  const db = readOngoingDatabase();
  const existingIndex = db.ongoingTests.findIndex(t => t.id === test.id);
  
  if (existingIndex >= 0) {
    db.ongoingTests[existingIndex] = test;
  } else {
    db.ongoingTests.push(test);
  }
  
  writeOngoingDatabase(db);
}

export function getOngoingTest(id: string): OngoingTest | null {
  const db = readOngoingDatabase();
  return db.ongoingTests.find(test => test.id === id) || null;
}

export function getAllOngoingTests(): OngoingTest[] {
  const db = readOngoingDatabase();
  return db.ongoingTests.sort((a, b) => b.lastSavedAt - a.lastSavedAt);
}

export function deleteOngoingTest(id: string): boolean {
  const db = readOngoingDatabase();
  const initialLength = db.ongoingTests.length;
  db.ongoingTests = db.ongoingTests.filter(test => test.id !== id);
  
  if (db.ongoingTests.length < initialLength) {
    writeOngoingDatabase(db);
    return true;
  }
  return false;
}
