const pdf = require('pdf-parse');
const fs = require('fs');

async function debugExplanations() {
  const buffer = fs.readFileSync('/Users/aaditbansal/Documents/decathing/deca_sample_exam.pdf');
  const data = await pdf(buffer);
  const text = data.text;
  
  // Find the answer key section
  const answerKeyStart = text.indexOf('MARKETING CLUSTER EXAM—KEY');
  if (answerKeyStart === -1) {
    console.log('Answer key not found');
    return;
  }
  
  console.log(`Answer key starts at: ${answerKeyStart}`);
  
  // Look for explanations patterns after the answer key
  const textAfterAnswers = text.slice(answerKeyStart);
  const lowerAfterAnswers = textAfterAnswers.toLowerCase();
  
  const explPatterns = [
    'explanations', 'rationales', 'answer explanations', 'explanations:', 'rationales:',
    'answer explanation', 'test.*explanation'
  ];
  
  let explIdx = -1;
  for (const pattern of explPatterns) {
    const regex = new RegExp(pattern, 'i');
    const match = lowerAfterAnswers.match(regex);
    if (match) {
      explIdx = answerKeyStart + match.index;
      console.log(`Found explanations pattern "${pattern}" at index ${explIdx}`);
      console.log(`Context: "${text.slice(explIdx - 50, explIdx + 100)}"`);
      break;
    }
  }
  
  if (explIdx === -1) {
    console.log('No explanations section found');
    console.log('Looking for other patterns...');
    
    // Look for other patterns that might indicate explanations
    const otherPatterns = [
      'rationale', 'explanation', 'source:', 'copyright'
    ];
    
    for (const pattern of otherPatterns) {
      const regex = new RegExp(pattern, 'i');
      const match = lowerAfterAnswers.match(regex);
      if (match) {
        const idx = answerKeyStart + match.index;
        console.log(`Found "${pattern}" at index ${idx}`);
        console.log(`Context: "${text.slice(idx - 50, idx + 100)}"`);
      }
    }
  } else {
    const explanationsText = text.slice(explIdx);
    console.log(`\nExplanations text length: ${explanationsText.length}`);
    console.log(`First 1000 chars of explanations: ${explanationsText.slice(0, 1000)}`);
  }
}

debugExplanations().catch(console.error);
