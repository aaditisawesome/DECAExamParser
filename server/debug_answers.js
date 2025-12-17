const pdf = require('pdf-parse');
const fs = require('fs');

async function debugAnswers() {
  const buffer = fs.readFileSync('/Users/aaditbansal/Documents/decathing/deca_sample_exam.pdf');
  const data = await pdf(buffer);
  const text = data.text;
  
  // Find the answer key section
  const answerKeyStart = text.indexOf('MARKETING CLUSTER EXAM—KEY');
  if (answerKeyStart === -1) {
    console.log('Answer key not found');
    return;
  }
  
  const answerKeyText = text.slice(answerKeyStart, answerKeyStart + 2000);
  console.log('Answer key section:');
  console.log(answerKeyText);
  
  // Look for patterns
  const lines = answerKeyText.split('\n');
  console.log('\nLooking for answer patterns:');
  
  for (let i = 0; i < Math.min(50, lines.length); i++) {
    const line = lines[i].trim();
    if (line.match(/^\d+/) && line.match(/[A-D]/)) {
      console.log(`Line ${i}: "${line}"`);
    }
  }
}

debugAnswers().catch(console.error);




