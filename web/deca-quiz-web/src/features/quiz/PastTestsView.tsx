import { useAtom } from 'jotai'
import { pastTestsAtom, showPastTestsAtom, testReportAtom } from '../../state/quizState'
import type { TestReport } from '../../state/quizState'
import { useEffect, useState } from 'react'

function formatDate(timestamp: number): string {
	return new Date(timestamp).toLocaleString()
}

function formatDuration(seconds: number): string {
	const hours = Math.floor(seconds / 3600)
	const minutes = Math.floor((seconds % 3600) / 60)
	const secs = seconds % 60
	
	if (hours > 0) {
		return `${hours}h ${minutes}m ${secs}s`
	} else if (minutes > 0) {
		return `${minutes}m ${secs}s`
	} else {
		return `${secs}s`
	}
}

function getPerformanceColor(percentage: number): string {
	if (percentage >= 90) return 'text-green-600'
	if (percentage >= 75) return 'text-blue-600'
	if (percentage >= 50) return 'text-yellow-600'
	return 'text-red-600'
}

async function fetchPastTests(): Promise<TestReport[]> {
	const response = await fetch('/api/past-tests')
	if (!response.ok) {
		const errorText = await response.text()
		console.error('API Error Response:', errorText)
		throw new Error(`Failed to fetch past tests: ${response.status} ${response.statusText}`)
	}
	const data = await response.json()
	return data.tests
}

async function deleteTestReport(id: string): Promise<void> {
	const response = await fetch(`/api/test-report/${id}`, {
		method: 'DELETE'
	})
	if (!response.ok) throw new Error('Failed to delete test report')
}

export function PastTestsView() {
	const [pastTests, setPastTests] = useAtom(pastTestsAtom)
	const [showPastTests, setShowPastTests] = useAtom(showPastTestsAtom)
	const [, setTestReport] = useAtom(testReportAtom)
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		if (showPastTests) {
			loadPastTests()
		}
	}, [showPastTests])

	const loadPastTests = async () => {
		setLoading(true)
		setError(null)
		try {
			const tests = await fetchPastTests()
			setPastTests(tests)
		} catch (err) {
			console.error('Error loading past tests:', err)
			setError(err instanceof Error ? err.message : 'Failed to load past tests')
		} finally {
			setLoading(false)
		}
	}

	const handleDeleteTest = async (id: string) => {
		if (!confirm('Are you sure you want to delete this test report?')) return
		
		try {
			await deleteTestReport(id)
			setPastTests(pastTests.filter(test => test.id !== id))
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Failed to delete test report')
		}
	}

	const handleViewTest = (test: TestReport) => {
		console.log('PastTestsView - handleViewTest called with test:', test)
		console.log('PastTestsView - test.codeAreaStats:', test.codeAreaStats)
		console.log('PastTestsView - test.codeAreaStats.length:', test.codeAreaStats?.length)
		setTestReport(test)
		setShowPastTests(false)
	}

	if (!showPastTests) return null

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h2 className="text-2xl font-bold">Past Tests</h2>
				<button
					onClick={() => setShowPastTests(false)}
					className="rounded-md bg-slate-600 px-4 py-2 text-white hover:bg-slate-700"
				>
					Close
				</button>
			</div>

			{loading && (
				<div className="text-center py-8">
					<div className="text-slate-600">Loading past tests...</div>
				</div>
			)}

			{error && (
				<div className="rounded-md bg-red-50 border border-red-200 p-4">
					<div className="text-red-800">Error: {error}</div>
					<button
						onClick={loadPastTests}
						className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
					>
						Try again
					</button>
				</div>
			)}

			{!loading && !error && pastTests.length === 0 && (
				<div className="text-center py-8">
					<div className="text-slate-600">No past tests found.</div>
				</div>
			)}

			{!loading && !error && pastTests.length > 0 && (
				<div className="space-y-4">
					{pastTests.map((test) => (
						<div key={test.id} className="rounded-lg border bg-white p-6">
							<div className="flex items-center justify-between">
								<div className="flex-1">
									<div className="flex items-center gap-3 mb-2">
										<h3 className="text-lg font-semibold">{test.testName}</h3>
										<span className={`text-sm font-semibold ${getPerformanceColor(test.percentage)}`}>
											{test.percentage}%
										</span>
									</div>
									<div className="text-sm text-slate-600">
										Completed on {formatDate(test.completedAt)} • Duration: {formatDuration(test.duration)}
									</div>
									<div className="text-sm text-slate-600">
										{test.correctAnswers} / {test.totalQuestions} correct
									</div>
									{test.codeAreaStats.length > 0 && (
										<div className="mt-2 flex flex-wrap gap-2">
											{test.codeAreaStats.map((area) => (
												<span
													key={area.codeArea}
													className="rounded bg-slate-100 px-2 py-1 text-xs font-medium"
												>
													{area.codeArea}: {area.percentage}%
												</span>
											))}
										</div>
									)}
								</div>
								<div className="flex gap-2">
									<button
										onClick={() => handleViewTest(test)}
										className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
									>
										View Details
									</button>
									<button
										onClick={() => handleDeleteTest(test.id)}
										className="rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700"
									>
										Delete
									</button>
								</div>
							</div>
						</div>
					))}
				</div>
			)}
		</div>
	)
}
