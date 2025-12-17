import express from 'express';
import type { Request, Response } from 'express';
import cors from 'cors';
import multer from 'multer';
import { parseExamFromPdfBuffer } from './pdf/parseExam';
import { generateTestReportPDF } from './pdf/generateReport';
import { saveTestReport, getAllTestReports, getTestReport, deleteTestReport, generateTestReport, saveOngoingTest, getOngoingTest, getAllOngoingTests, deleteOngoingTest } from './database/testDatabase';
import { TestReport, OngoingTest } from './types/testReport';

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

app.get('/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/upload', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    const questions = await parseExamFromPdfBuffer(req.file.buffer);
    res.json({ questions });
  } catch (error) {
    console.error('Upload parse error', error);
    res.status(500).json({ error: 'Failed to parse PDF' });
  }
});

// Submit test results and generate report
app.post('/api/submit-test', (req: Request, res: Response) => {
  try {
    const { testName, questions, answers, startedAt, endedAt } = req.body;
    
    if (!testName || !questions || !answers || !startedAt || !endedAt) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const report = generateTestReport(testName, questions, answers, startedAt, endedAt);
    saveTestReport(report);
    
    res.json({ report });
  } catch (error) {
    console.error('Submit test error', error);
    res.status(500).json({ error: 'Failed to submit test results' });
  }
});

// Get all past tests
app.get('/api/past-tests', (req: Request, res: Response) => {
  try {
    const tests = getAllTestReports();
    res.json({ tests });
  } catch (error) {
    console.error('Get past tests error', error);
    res.status(500).json({ error: 'Failed to retrieve past tests' });
  }
});

// Get specific test report
app.get('/api/test-report/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: 'Missing test ID' });
    }
    
    const report = getTestReport(id);
    
    if (!report) {
      return res.status(404).json({ error: 'Test report not found' });
    }
    
    res.json({ report });
  } catch (error) {
    console.error('Get test report error', error);
    res.status(500).json({ error: 'Failed to retrieve test report' });
  }
});

// Delete test report
app.delete('/api/test-report/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: 'Missing test ID' });
    }
    
    const deleted = deleteTestReport(id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Test report not found' });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Delete test report error', error);
    res.status(500).json({ error: 'Failed to delete test report' });
  }
});

// Generate PDF report
app.get('/api/test-report/:id/pdf', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: 'Missing test ID' });
    }
    
    const report = getTestReport(id);
    
    if (!report) {
      return res.status(404).json({ error: 'Test report not found' });
    }
    
    const pdfBuffer = await generateTestReportPDF(report);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="test-report-${report.testName.replace(/[^a-zA-Z0-9]/g, '-')}-${new Date(report.completedAt).toISOString().split('T')[0]}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Generate PDF error', error);
    res.status(500).json({ error: 'Failed to generate PDF report' });
  }
});

// Save ongoing test progress
app.post('/api/ongoing-test', (req: Request, res: Response) => {
  try {
    const test: OngoingTest = req.body;
    
    if (!test.id || !test.testName || !test.questions || !test.answers) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    test.lastSavedAt = Date.now();
    saveOngoingTest(test);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Save ongoing test error', error);
    res.status(500).json({ error: 'Failed to save ongoing test' });
  }
});

// Get all ongoing tests
app.get('/api/ongoing-tests', (req: Request, res: Response) => {
  try {
    const tests = getAllOngoingTests();
    res.json({ tests });
  } catch (error) {
    console.error('Get ongoing tests error', error);
    res.status(500).json({ error: 'Failed to retrieve ongoing tests' });
  }
});

// Get specific ongoing test
app.get('/api/ongoing-test/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: 'Missing test ID' });
    }
    
    const test = getOngoingTest(id);
    
    if (!test) {
      return res.status(404).json({ error: 'Ongoing test not found' });
    }
    
    res.json({ test });
  } catch (error) {
    console.error('Get ongoing test error', error);
    res.status(500).json({ error: 'Failed to retrieve ongoing test' });
  }
});

// Delete ongoing test
app.delete('/api/ongoing-test/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: 'Missing test ID' });
    }
    
    const deleted = deleteOngoingTest(id);
    
    if (!deleted) {
      return res.status(404).json({ error: 'Ongoing test not found' });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Delete ongoing test error', error);
    res.status(500).json({ error: 'Failed to delete ongoing test' });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});


