import { useAtom, useSetAtom } from 'jotai'
import { useState } from 'react'
import { testReportAtom, showPastTestsAtom, setTestReportAtom } from '../../state/quizState'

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

function getPerformanceBg(percentage: number): string {
	if (percentage >= 90) return 'bg-green-50 border-green-200'
	if (percentage >= 75) return 'bg-blue-50 border-blue-200'
	if (percentage >= 50) return 'bg-yellow-50 border-yellow-200'
	return 'bg-red-50 border-red-200'
}

export function TestReportView() {
	const [report] = useAtom(testReportAtom)
	const [, setShowPastTests] = useAtom(showPastTestsAtom)
	const setTestReport = useSetAtom(setTestReportAtom)
	const [isDownloading, setIsDownloading] = useState(false)

	if (!report) return null

	// Debug logging
	console.log('TestReportView - report:', report)
	console.log('TestReportView - codeAreaStats:', report.codeAreaStats)
	console.log('TestReportView - codeAreaStats.length:', report.codeAreaStats?.length)

	const handleDownloadPDF = async () => {
		if (isDownloading) return // Prevent multiple simultaneous downloads
		
		setIsDownloading(true)
		let retryCount = 0
		const maxRetries = 3
		
		while (retryCount < maxRetries) {
			try {
				console.log(`Attempting PDF download (attempt ${retryCount + 1}/${maxRetries})`)
				
				// Create an AbortController for timeout
				const controller = new AbortController()
				const timeoutId = setTimeout(() => controller.abort(), 30000) // 30 second timeout
				
				const response = await fetch(`http://localhost:4000/api/test-report/${report.id}/pdf`, {
					method: 'GET',
					headers: {
						'Accept': 'application/pdf',
					},
					signal: controller.signal,
				})
				
				clearTimeout(timeoutId)
				
				if (!response.ok) {
					const errorText = await response.text()
					console.error('Server error:', response.status, errorText)
					throw new Error(`Server error: ${response.status} - ${errorText}`)
				}
				
				const blob = await response.blob()
				
				if (blob.size === 0) {
					throw new Error('Received empty PDF file')
				}
				
				console.log('PDF blob received, size:', blob.size)
				
				// Create download link
				const url = window.URL.createObjectURL(blob)
				const a = document.createElement('a')
				a.href = url
				a.download = `test-report-${report.testName.replace(/[^a-zA-Z0-9]/g, '-')}-${new Date(report.completedAt).toISOString().split('T')[0]}.pdf`
				a.style.display = 'none'
				
				// Add to DOM, click, and clean up
				document.body.appendChild(a)
				a.click()
				
				// Clean up after a short delay
				setTimeout(() => {
					window.URL.revokeObjectURL(url)
					document.body.removeChild(a)
				}, 100)
				
				console.log('PDF download initiated successfully')
				break // Success, exit retry loop
				
			} catch (error) {
				console.error(`PDF download attempt ${retryCount + 1} failed:`, error)
				
				// Handle specific error types
				if (error instanceof Error) {
					if (error.name === 'AbortError') {
						console.error('Request timed out')
						alert('PDF generation timed out. Please try again.')
					} else if (error.message.includes('Failed to fetch')) {
						console.error('Network error - server may be down')
						alert('Cannot connect to server. Please make sure the server is running.')
					}
				}
				
				retryCount++
				
				if (retryCount >= maxRetries) {
					console.error('All PDF download attempts failed')
					alert(`Failed to download PDF after ${maxRetries} attempts. Please check if the server is running and try again.`)
				} else {
					// Wait before retrying
					await new Promise(resolve => setTimeout(resolve, 1000 * retryCount))
				}
			}
		}
		
		setIsDownloading(false)
	}

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h2 className="text-2xl font-bold">Test Report</h2>
				<div className="flex gap-2">
					<button
						onClick={handleDownloadPDF}
						disabled={isDownloading}
						className={`rounded-md px-4 py-2 text-white flex items-center gap-2 ${
							isDownloading 
								? 'bg-gray-400 cursor-not-allowed' 
								: 'bg-blue-600 hover:bg-blue-700'
						}`}
					>
						{isDownloading ? (
							<>
								<svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
									<circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
									<path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
								</svg>
								Generating PDF...
							</>
						) : (
							<>
								<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
								</svg>
								Download PDF
							</>
						)}
					</button>
					<button
						onClick={() => setTestReport(null)}
						className="rounded-md border border-slate-300 px-4 py-2 text-slate-700 hover:bg-slate-50"
					>
						Back to Home
					</button>
					<button
						onClick={() => setShowPastTests(true)}
						className="rounded-md bg-slate-600 px-4 py-2 text-white hover:bg-slate-700"
					>
						View Past Tests
					</button>
				</div>
			</div>

			{/* Overall Performance */}
			<div className={`rounded-lg border p-6 ${getPerformanceBg(report.percentage)}`}>
				<div className="flex items-center justify-between">
					<div>
						<h3 className="text-lg font-semibold">Overall Performance</h3>
						<p className="text-sm text-slate-600">
							Completed on {formatDate(report.completedAt)} • Duration: {formatDuration(report.duration)}
						</p>
					</div>
					<div className="text-right">
						<div className={`text-3xl font-bold ${getPerformanceColor(report.percentage)}`}>
							{report.percentage}%
						</div>
						<p className="text-sm text-slate-600">
							{report.correctAnswers} / {report.totalQuestions} correct
						</p>
					</div>
				</div>
			</div>

			{/* Code Area Performance */}
			{report.codeAreaStats.length > 0 && (
				<div className="rounded-lg border bg-white p-6">
					<h3 className="text-lg font-semibold mb-4">Performance by Code Area</h3>
					<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
						{report.codeAreaStats.map((area) => (
							<div key={area.codeArea} className="rounded-md border p-4">
								<div className="flex items-center justify-between mb-2">
									<h4 className="font-medium">{area.codeArea}</h4>
									<span className={`text-sm font-semibold ${getPerformanceColor(area.percentage)}`}>
										{area.percentage}%
									</span>
								</div>
								<div className="text-xs text-slate-600">
									{area.correct} / {area.total} correct
								</div>
								<div className="mt-2 h-2 w-full rounded-full bg-slate-200">
									<div
										className={`h-2 rounded-full ${
											area.percentage >= 75 ? 'bg-green-500' : 
											area.percentage >= 50 ? 'bg-yellow-500' : 'bg-red-500'
										}`}
										style={{ width: `${area.percentage}%` }}
									/>
								</div>
							</div>
						))}
					</div>
				</div>
			)}

			{/* Detailed Results */}
			<div className="rounded-lg border bg-white p-6">
				<h3 className="text-lg font-semibold mb-4">Detailed Results</h3>
				<div className="space-y-3">
					{report.results.map((result) => (
						<div
							key={result.questionNumber}
							className={`rounded-md border p-4 ${
								result.isCorrect ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
							}`}
						>
							<div className="flex items-start justify-between">
								<div className="flex-1">
									<div className="flex items-center gap-2 mb-2">
										<span className="font-medium">Question {result.questionNumber}</span>
										{result.codeArea && (
											<span className="rounded bg-slate-100 px-2 py-1 text-xs font-medium">
												{result.codeArea}
											</span>
										)}
										<span
											className={`rounded px-2 py-1 text-xs font-medium ${
												result.isCorrect
													? 'bg-green-100 text-green-800'
													: 'bg-red-100 text-red-800'
											}`}
										>
											{result.isCorrect ? 'Correct' : 'Incorrect'}
										</span>
									</div>
									<div className="text-sm text-slate-600">
										<strong>Your answer:</strong> {result.userAnswer || 'No answer'}
									</div>
									<div className="text-sm text-slate-600">
										<strong>Correct answer:</strong> {result.correctAnswer}
									</div>
									{result.explanation && (
										<div className="mt-2 text-sm text-slate-700">
											<strong>Explanation:</strong> {result.explanation}
										</div>
									)}
								</div>
							</div>
						</div>
					))}
				</div>
			</div>
		</div>
	)
}
