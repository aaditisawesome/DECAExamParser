import { useState } from 'react'
import axios from 'axios'
import { useSetAtom } from 'jotai'
import { startQuizAtom } from '../../state/quizState'
import type { ExamQuestion } from '../../state/quizState'

type UploadViewProps = {
  onStart: () => void
}

export function UploadView({ onStart }: UploadViewProps) {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const startQuiz = useSetAtom(startQuizAtom)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return

    setLoading(true)
    setError(null)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await axios.post<{ questions: ExamQuestion[] }>(
        'http://localhost:4000/api/upload',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        },
      )
      startQuiz(response.data.questions)
      onStart()
    } catch (err) {
      console.error('Upload error:', err)
      setError('Failed to parse PDF. Please ensure it is a valid DECA-style exam.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-xl space-y-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="file"
          accept="application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
        />
        <button
          type="submit"
          disabled={!file || loading}
          className="rounded-md bg-blue-600 px-4 py-2 text-white disabled:opacity-50 hover:bg-blue-700 disabled:hover:bg-blue-600"
        >
          {loading ? 'Parsing…' : 'Start Quiz'}
        </button>
      </form>
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <p className="text-slate-600 text-sm">PDF should include questions, answer key, and explanations.</p>
    </div>
  )
}
