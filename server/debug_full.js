const pdf = require('pdf-parse');
const fs = require('fs');

async function debugFull() {
  const buffer = fs.readFileSync('/Users/aaditbansal/Documents/decathing/deca_sample_exam.pdf');
  const data = await pdf(buffer);
  const text = data.text;
  
  // Find the answer key section
  const answerKeyStart = text.indexOf('MARKETING CLUSTER EXAM—KEY');
  if (answerKeyStart === -1) {
    console.log('Answer key not found');
    return;
  }
  
  // Get a larger section of the answer key
  const answerKeyText = text.slice(answerKeyStart, answerKeyStart + 5000);
  console.log('Answer key section (first 5000 chars):');
  console.log(answerKeyText);
  
  // Look for all answer patterns
  const lines = answerKeyText.split('\n');
  console.log('\nLooking for all answer patterns:');
  
  let answerCount = 0;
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
        console.log(`Line ${i}: "${line}" -> Q${m[1]} = ${m[2]}`);
        answerCount++;
        break;
      }
    }
  }
  
  console.log(`\nTotal answers found: ${answerCount}`);
}

debugFull().catch(console.error);




