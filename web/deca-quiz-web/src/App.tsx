import { useState } from 'react'

import { UploadView } from './features/upload/UploadView'
import { QuizView } from './features/quiz/QuizView'
import { PastTestsView } from './features/quiz/PastTestsView'
import { TestReportView } from './features/quiz/TestReportView'
import { useAtom } from 'jotai'
import { quizAtom, showPastTestsAtom, testReportAtom } from './state/quizState'

function App() {
  const [hasStarted, setHasStarted] = useState(false)
  const [quiz] = useAtom(quizAtom)
  const [showPastTests, setShowPastTests] = useAtom(showPastTestsAtom)
  const [testReport] = useAtom(testReportAtom)

  return (
    <div className="container-page py-6">
      <header className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">DECA Sample Exam Trainer</h1>
            <p className="text-slate-600">Upload a DECA-style PDF to begin.</p>
          </div>
          <button 
            onClick={() => setShowPastTests(true)} 
            className="rounded border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Past Tests
          </button>
        </div>
      </header>
      {showPastTests ? (
        <PastTestsView />
      ) : testReport ? (
        <TestReportView />
      ) : !hasStarted || quiz.questions.length === 0 ? (
        <UploadView onStart={() => setHasStarted(true)} />
      ) : (
        <QuizView />
      )}
    </div>
  )
}

export default App
