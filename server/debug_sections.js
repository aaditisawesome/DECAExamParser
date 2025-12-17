const pdf = require('pdf-parse');
const fs = require('fs');

async function debugSections() {
  const buffer = fs.readFileSync('/Users/aaditbansal/Documents/decathing/deca_sample_exam.pdf');
  const data = await pdf(buffer);
  const text = data.text;
  
  // Find the answer key section
  const answerKeyStart = text.indexOf('MARKETING CLUSTER EXAM—KEY');
  if (answerKeyStart === -1) {
    console.log('Answer key not found');
    return;
  }
  
  // Find the explanations section - look for it after the answer key
  const explStart = text.indexOf('rationale', answerKeyStart);
  if (explStart === -1) {
    console.log('Explanations not found after answer key');
    // Just use the end of the text
    const explStart = text.length;
  }
  
  console.log(`Answer key starts at: ${answerKeyStart}`);
  console.log(`Explanations start at: ${explStart}`);
  console.log(`Answer key length: ${explStart - answerKeyStart}`);
  
  // Get the full answer key section
  const answerKeyText = text.slice(answerKeyStart, explStart);
  console.log(`\nAnswer key text length: ${answerKeyText.length}`);
  
  // Look for all answer patterns in the full section
  const lines = answerKeyText.split('\n');
  console.log(`\nTotal lines in answer key: ${lines.length}`);
  
  let answerCount = 0;
  const answers = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Try different patterns
    const patterns = [
      /^(\d{1,3})\s*[).\-:]\s{1,3}([A-D])\b/i,
      /^(\d{1,3})\s+([A-D])\b/i,
      /^(\d{1,3})\s*[).\-:]\s*([A-D])\s/i,
      /^(\d{1,3})\s*[).\-:]\s*([A-D])$/i,
      /^(\d{1,3})\s*[).\-:]\s{2,}([A-D])\b/i,
    ];
    
    for (const pattern of patterns) {
      const m = line.match(pattern);
      if (m && m[1] && m[2]) {
        const qNum = Number(m[1]);
        const answer = m[2].toUpperCase();
        answers.push({ qNum, answer });
        answerCount++;
        break;
      }
    }
  }
  
  console.log(`\nTotal answers found: ${answerCount}`);
  console.log(`First 10 answers:`, answers.slice(0, 10));
  console.log(`Last 10 answers:`, answers.slice(-10));
  
  // Check for gaps
  const questionNums = answers.map(a => a.qNum).sort((a, b) => a - b);
  console.log(`\nQuestion numbers found: ${questionNums.slice(0, 10)}...${questionNums.slice(-10)}`);
  
  // Check for missing questions
  const missing = [];
  for (let i = 1; i <= 100; i++) {
    if (!questionNums.includes(i)) {
      missing.push(i);
    }
  }
  console.log(`Missing questions: ${missing.slice(0, 20)}${missing.length > 20 ? '...' : ''}`);
}

debugSections().catch(console.error);

