export type ExamChoice = {
	id: string
	text: string
}

export type ExamQuestion = {
	number: number
	prompt: string
	choices: ExamChoice[]
	correctChoiceId: string
	explanation?: string
}

export interface TestResult {
	questionNumber: number
	userAnswer: string
	correctAnswer: string
	isCorrect: boolean
	explanation?: string | undefined
	codeArea?: string | undefined
}

export interface CodeAreaStats {
	codeArea: string
	total: number
	correct: number
	incorrect: number
	percentage: number
}

export interface TestReport {
	id: string
	testName: string
	completedAt: number
	duration: number // in seconds
	totalQuestions: number
	correctAnswers: number
	incorrectAnswers: number
	percentage: number
	results: TestResult[]
	codeAreaStats: CodeAreaStats[]
}

export type Quiz = {
	questions: ExamQuestion[]
	currentIndex: number
	answers: Record<number, string | undefined>
	isComplete: boolean
	startedAt?: number
	endedAt?: number
}

export const emptyQuiz: Quiz = {
	questions: [],
	currentIndex: 0,
	answers: {},
	isComplete: false,
}

import { atom } from 'jotai'

export const quizAtom = atom<Quiz>(emptyQuiz)

export const scoreAtom = atom((get) => {
	const quiz = get(quizAtom)
	let correct = 0
	for (const q of quiz.questions) {
		const chosen = quiz.answers[q.number]
		if (chosen && chosen === q.correctChoiceId) correct++
	}
	return { correct, total: quiz.questions.length, percent: quiz.questions.length ? Math.round((correct / quiz.questions.length) * 100) : 0 }
})

export const canNavigateAtom = atom((get) => {
	const quiz = get(quizAtom)
	return {
		prev: quiz.currentIndex > 0,
		next: quiz.currentIndex < Math.max(0, quiz.questions.length - 1),
	}
})

export const setAnswerAtom = atom(null, (get, set, answerId: string) => {
	const quiz = get(quizAtom)
	const question = quiz.questions[quiz.currentIndex]
	if (!question) return
	set(quizAtom, {
		...quiz,
		answers: { ...quiz.answers, [question.number]: answerId },
	})
})

export const navigateAtom = atom(null, (get, set, direction: 'next' | 'prev' | number) => {
	const quiz = get(quizAtom)
	const maxIndex = Math.max(0, quiz.questions.length - 1)
	let nextIndex = quiz.currentIndex
	if (direction === 'next') nextIndex = Math.min(maxIndex, quiz.currentIndex + 1)
	else if (direction === 'prev') nextIndex = Math.max(0, quiz.currentIndex - 1)
	else if (typeof direction === 'number') nextIndex = Math.min(maxIndex, Math.max(0, direction))
	set(quizAtom, { ...quiz, currentIndex: nextIndex })
})

export const completeQuizAtom = atom(null, (get, set) => {
	const quiz = get(quizAtom)
	set(quizAtom, { ...quiz, isComplete: true, endedAt: Date.now() })
})

export const setTestReportAtom = atom(null, (_get, set, report: TestReport | null) => {
	set(testReportAtom, report)
})

export const startQuizAtom = atom(null, (_get, set, questions: ExamQuestion[]) => {
	set(quizAtom, { questions, currentIndex: 0, answers: {}, isComplete: false, startedAt: Date.now(), endedAt: undefined })
})

export const resetQuizAtom = atom(null, (_get, set) => {
	set(quizAtom, emptyQuiz)
})

export const elapsedSecondsAtom = atom((get) => {
	const { startedAt, endedAt, isComplete } = get(quizAtom)
	const end = isComplete && endedAt ? endedAt : Date.now()
	return startedAt ? Math.max(0, Math.floor((end - startedAt) / 1000)) : 0
})

// Test report atoms
export const testReportAtom = atom<TestReport | null>(null)
export const pastTestsAtom = atom<TestReport[]>([])
export const showPastTestsAtom = atom<boolean>(false)

// Ongoing test atoms
export interface OngoingTestData {
	id: string
	testName: string
	fileName: string
	lastSavedAt: number
}

export const ongoingTestIdAtom = atom<string | null>(null)
export const ongoingTestsListAtom = atom<OngoingTestData[]>([])

export const resumeQuizAtom = atom(null, (_get, set, data: { questions: ExamQuestion[], currentIndex: number, answers: Record<number, string>, startedAt: number, testId: string }) => {
	set(quizAtom, { 
		questions: data.questions, 
		currentIndex: data.currentIndex, 
		answers: data.answers, 
		isComplete: false, 
		startedAt: data.startedAt, 
		endedAt: undefined 
	})
	set(ongoingTestIdAtom, data.testId)
})
