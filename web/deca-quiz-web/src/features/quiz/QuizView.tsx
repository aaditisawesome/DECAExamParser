import { useAtom, useSetAtom } from 'jotai'
import { quizAtom, setAnswerAtom, navigateAtom, canNavigateAtom, scoreAtom, completeQuizAtom, elapsedSecondsAtom, resetQuizAtom, testReportAtom, setTestReportAtom } from '../../state/quizState'
import { useEffect, useState } from 'react'
import { TestReportView } from './TestReportView'

function formatSeconds(total: number) {
	const m = Math.floor(total / 60)
	const s = total % 60
	return `${m}:${s.toString().padStart(2, '0')}`
}

function motivation(percent: number) {
	if (percent >= 90) return 'Outstanding! Keep pushing.'
	if (percent >= 75) return 'Great job! You’re on track.'
	if (percent >= 50) return 'Nice progress! Keep going.'
	return 'You’ve got this! Every question helps.'
}

export function QuizView() {
	const [quiz] = useAtom(quizAtom)
	const [nav] = useAtom(canNavigateAtom)
	const [score] = useAtom(scoreAtom)
	const [elapsed] = useAtom(elapsedSecondsAtom)
	const [testReport] = useAtom(testReportAtom)
	const setAnswer = useSetAtom(setAnswerAtom)
	const navigate = useSetAtom(navigateAtom)
	const complete = useSetAtom(completeQuizAtom)
	const reset = useSetAtom(resetQuizAtom)
	const setTestReport = useSetAtom(setTestReportAtom)

	const [, setTick] = useState(0)
	const [submitting, setSubmitting] = useState(false)
	const [testName, setTestName] = useState('')

	useEffect(() => {
		const id = setInterval(() => setTick((t) => t + 1), 1000)
		return () => clearInterval(id)
	}, [])

	const handleCompleteQuiz = async () => {
		if (!quiz.startedAt || !quiz.endedAt) return
		
		setSubmitting(true)
		try {
			const response = await fetch('/api/submit-test', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					testName: testName || `Test ${new Date().toLocaleDateString()}`,
					questions: quiz.questions,
					answers: quiz.answers,
					startedAt: quiz.startedAt,
					endedAt: quiz.endedAt,
				}),
			})

			if (!response.ok) {
				const errorText = await response.text()
				console.error('API Error Response:', errorText)
				throw new Error(`Failed to submit test results: ${response.status} ${response.statusText}`)
			}

			const data = await response.json()
			setTestReport(data.report)
		} catch (error) {
			console.error('Error submitting test:', error)
			console.error('Error details:', error instanceof Error ? error.message : 'Unknown error')
			alert(`Failed to submit test results: ${error instanceof Error ? error.message : 'Unknown error'}`)
		} finally {
			setSubmitting(false)
		}
	}

	// Show test report if available
	if (testReport) {
		return <TestReportView />
	}

	if (!quiz.questions.length) return null
	const q = quiz.questions[quiz.currentIndex]
	const chosen = quiz.answers[q.number]
	const isCorrect = chosen ? chosen === q.correctChoiceId : undefined
	const progress = quiz.questions.length ? Math.round(((quiz.currentIndex + 1) / quiz.questions.length) * 100) : 0

	return (
		<div className="space-y-6">
			<div className="sticky top-0 z-10 bg-white py-2">
				<div className="mb-2 flex items-center justify-between text-sm text-slate-600">
					<div>Question {quiz.currentIndex + 1} of {quiz.questions.length}</div>
					<div className="flex items-center gap-3">
						<span>Time: {formatSeconds(elapsed)}</span>
						<button onClick={() => reset()} className="rounded border px-2 py-1">Restart</button>
					</div>
				</div>
				<div className="h-2 w-full overflow-hidden rounded bg-slate-200">
					<div className="h-full bg-blue-600" style={{ width: `${progress}%` }} />
				</div>
			</div>

			<div className="grid gap-6 md:grid-cols-[1fr_280px]">
				<section className="space-y-4">
					<h2 className="text-lg font-medium">{q.number}. {q.prompt}</h2>

					<div className="grid gap-3">
						{q.choices.map((c) => {
							const isChosen = chosen === c.id
							const status = chosen ? (c.id === q.correctChoiceId ? 'correct' : (isChosen ? 'wrong' : 'neutral')) : 'neutral'
							return (
								<button key={c.id} onClick={() => setAnswer(c.id)} className={[
									'flex items-start gap-3 rounded-md border px-4 py-3 text-left',
									status === 'correct' ? 'border-green-600 bg-green-50' : '',
									status === 'wrong' ? 'border-red-600 bg-red-50' : '',
									status === 'neutral' ? 'border-slate-300 hover:bg-slate-50' : '',
								].join(' ')}>
								<span className="font-semibold w-6">{c.id}.</span>
								<span>{c.text}</span>
							</button>
							)
						})}
					</div>

					{chosen && (
						<div className={['rounded-md border p-4', isCorrect ? 'border-green-600 bg-green-50' : 'border-red-600 bg-red-50'].join(' ')}>
							<p className="font-medium mb-1">{isCorrect ? 'Correct!' : 'Incorrect.'} {motivation(score.percent)}</p>
							{q.explanation && <p className="text-sm text-slate-700">{q.explanation}</p>}
						</div>
					)}

					<div className="flex items-center gap-2 pt-2">
						<button disabled={!nav.prev} onClick={() => navigate('prev')} className="rounded-md border px-4 py-2 disabled:opacity-50">Previous</button>
						<button disabled={!nav.next} onClick={() => navigate('next')} className="rounded-md border px-4 py-2 disabled:opacity-50">Next</button>
						<div className="ml-auto text-sm text-slate-600">Score: {score.correct}/{score.total} ({score.percent}%)</div>
					</div>
				</section>

				<aside className="space-y-3">
					<div className="grid grid-cols-5 gap-2">
						{quiz.questions.map((qq, idx) => {
							const answered = quiz.answers[qq.number]
							return (
								<button key={`q-${qq.number}-${idx}`} onClick={() => navigate(idx)} className={[
									'rounded border px-2 py-2 text-sm',
									idx === quiz.currentIndex ? 'border-blue-600' : 'border-slate-300',
									answered ? 'bg-slate-100' : 'bg-white',
								].join(' ')}>
									{qq.number}
								</button>
							)
						})}
					</div>
					<button 
						onClick={() => {
							complete()
							handleCompleteQuiz()
						}} 
						disabled={submitting}
						className="w-full rounded-md bg-slate-900 px-3 py-2 text-white disabled:opacity-50"
					>
						{submitting ? 'Submitting...' : 'Finish & Submit'}
					</button>
				</aside>
			</div>

			{quiz.isComplete && !testReport && (
				<section className="rounded-md border p-4">
					<h3 className="text-lg font-medium mb-4">Test Complete!</h3>
					<div className="mb-4">
						<label htmlFor="testName" className="block text-sm font-medium text-slate-700 mb-2">
							Test Name (optional)
						</label>
						<input
							id="testName"
							type="text"
							value={testName}
							onChange={(e) => setTestName(e.target.value)}
							placeholder="Enter a name for this test"
							className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
						/>
					</div>
					<p className="text-slate-700 mb-4">You scored {score.correct} out of {score.total} ({score.percent}%).</p>
					<p className="text-slate-500 text-sm">Click "Finish & Submit" above to save your results and view detailed report.</p>
				</section>
			)}
		</div>
	)
}
