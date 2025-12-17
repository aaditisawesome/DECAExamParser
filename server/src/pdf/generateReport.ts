import puppeteer from 'puppeteer';
import { TestReport } from '../types/testReport';

export async function generateTestReportPDF(report: TestReport): Promise<Buffer> {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    
    // Generate HTML content for the report
    const htmlContent = generateReportHTML(report);
    
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    
    // Generate PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        right: '15mm',
        bottom: '20mm',
        left: '15mm'
      }
    });

    return Buffer.from(pdfBuffer);
  } finally {
    await browser.close();
  }
}

function generateReportHTML(report: TestReport): string {
  const formatDate = (timestamp: number): string => {
    return new Date(timestamp).toLocaleString();
  };

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const getPerformanceColor = (percentage: number): string => {
    if (percentage >= 90) return '#059669'; // green-600
    if (percentage >= 75) return '#2563eb'; // blue-600
    if (percentage >= 50) return '#d97706'; // yellow-600
    return '#dc2626'; // red-600
  };

  const getPerformanceBg = (percentage: number): string => {
    if (percentage >= 90) return '#f0fdf4'; // green-50
    if (percentage >= 75) return '#eff6ff'; // blue-50
    if (percentage >= 50) return '#fffbeb'; // yellow-50
    return '#fef2f2'; // red-50
  };

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Test Report - ${report.testName}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          line-height: 1.6;
          color: #374151;
          background: white;
        }
        
        .container {
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
        }
        
        .header {
          text-align: center;
          margin-bottom: 30px;
          border-bottom: 2px solid #e5e7eb;
          padding-bottom: 20px;
        }
        
        .header h1 {
          font-size: 28px;
          font-weight: bold;
          color: #111827;
          margin-bottom: 8px;
        }
        
        .header .subtitle {
          color: #6b7280;
          font-size: 16px;
        }
        
        .overall-performance {
          background: ${getPerformanceBg(report.percentage)};
          border: 1px solid ${report.percentage >= 90 ? '#bbf7d0' : report.percentage >= 75 ? '#bfdbfe' : report.percentage >= 50 ? '#fed7aa' : '#fecaca'};
          border-radius: 8px;
          padding: 24px;
          margin-bottom: 30px;
        }
        
        .overall-performance h2 {
          font-size: 20px;
          font-weight: 600;
          margin-bottom: 8px;
          color: #111827;
        }
        
        .overall-performance .meta {
          color: #6b7280;
          font-size: 14px;
          margin-bottom: 16px;
        }
        
        .performance-stats {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .performance-score {
          text-align: right;
        }
        
        .performance-score .percentage {
          font-size: 36px;
          font-weight: bold;
          color: ${getPerformanceColor(report.percentage)};
          line-height: 1;
        }
        
        .performance-score .details {
          color: #6b7280;
          font-size: 14px;
          margin-top: 4px;
        }
        
        .code-area-stats {
          margin-bottom: 30px;
        }
        
        .code-area-stats h2 {
          font-size: 20px;
          font-weight: 600;
          margin-bottom: 16px;
          color: #111827;
        }
        
        .code-area-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }
        
        .code-area-item {
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          padding: 16px;
          background: white;
        }
        
        .code-area-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }
        
        .code-area-name {
          font-weight: 500;
          color: #111827;
        }
        
        .code-area-percentage {
          font-size: 14px;
          font-weight: 600;
          color: ${report.codeAreaStats.length > 0 && report.codeAreaStats[0] ? getPerformanceColor(report.codeAreaStats[0].percentage) : '#6b7280'};
        }
        
        .code-area-details {
          color: #6b7280;
          font-size: 12px;
          margin-bottom: 8px;
        }
        
        .code-area-progress {
          height: 8px;
          background: #e5e7eb;
          border-radius: 4px;
          overflow: hidden;
        }
        
        .code-area-progress-bar {
          height: 100%;
          background: ${report.codeAreaStats.length > 0 && report.codeAreaStats[0] ? (report.codeAreaStats[0].percentage >= 75 ? '#10b981' : report.codeAreaStats[0].percentage >= 50 ? '#f59e0b' : '#ef4444') : '#ef4444'};
          border-radius: 4px;
        }
        
        .detailed-results {
          margin-bottom: 30px;
        }
        
        .detailed-results h2 {
          font-size: 20px;
          font-weight: 600;
          margin-bottom: 16px;
          color: #111827;
        }
        
        .question-result {
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          padding: 16px;
          margin-bottom: 12px;
          background: white;
        }
        
        .question-result.correct {
          border-color: #bbf7d0;
          background: #f0fdf4;
        }
        
        .question-result.incorrect {
          border-color: #fecaca;
          background: #fef2f2;
        }
        
        .question-header {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 8px;
        }
        
        .question-number {
          font-weight: 500;
          color: #111827;
        }
        
        .code-area-badge {
          background: #f3f4f6;
          color: #374151;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 500;
        }
        
        .status-badge {
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 500;
        }
        
        .status-badge.correct {
          background: #dcfce7;
          color: #166534;
        }
        
        .status-badge.incorrect {
          background: #fee2e2;
          color: #991b1b;
        }
        
        .question-details {
          font-size: 14px;
          color: #6b7280;
        }
        
        .question-details div {
          margin-bottom: 4px;
        }
        
        .question-details strong {
          color: #374151;
        }
        
        .footer {
          text-align: center;
          color: #6b7280;
          font-size: 12px;
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
        }
        
        @media print {
          .container {
            max-width: none;
            margin: 0;
            padding: 0;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Test Report</h1>
          <div class="subtitle">${report.testName}</div>
        </div>

        <div class="overall-performance">
          <h2>Overall Performance</h2>
          <div class="meta">
            Completed on ${formatDate(report.completedAt)} • Duration: ${formatDuration(report.duration)}
          </div>
          <div class="performance-stats">
            <div>
              <div class="performance-score">
                <div class="percentage">${report.percentage}%</div>
                <div class="details">${report.correctAnswers} / ${report.totalQuestions} correct</div>
              </div>
            </div>
          </div>
        </div>

        ${report.codeAreaStats.length > 0 ? `
        <div class="code-area-stats">
          <h2>Performance by Code Area</h2>
          <div class="code-area-grid">
            ${report.codeAreaStats.map(area => `
              <div class="code-area-item">
                <div class="code-area-header">
                  <div class="code-area-name">${area.codeArea}</div>
                  <div class="code-area-percentage">${area.percentage}%</div>
                </div>
                <div class="code-area-details">${area.correct} / ${area.total} correct</div>
                <div class="code-area-progress">
                  <div class="code-area-progress-bar" style="width: ${area.percentage}%"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
        ` : ''}

        <div class="detailed-results">
          <h2>Detailed Results</h2>
          ${report.results.map(result => `
            <div class="question-result ${result.isCorrect ? 'correct' : 'incorrect'}">
              <div class="question-header">
                <div class="question-number">Question ${result.questionNumber}</div>
                ${result.codeArea ? `<div class="code-area-badge">${result.codeArea}</div>` : ''}
                <div class="status-badge ${result.isCorrect ? 'correct' : 'incorrect'}">
                  ${result.isCorrect ? 'Correct' : 'Incorrect'}
                </div>
              </div>
              <div class="question-details">
                <div><strong>Your answer:</strong> ${result.userAnswer || 'No answer'}</div>
                <div><strong>Correct answer:</strong> ${result.correctAnswer}</div>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="footer">
          Generated on ${formatDate(Date.now())}
        </div>
      </div>
    </body>
    </html>
  `;
}
