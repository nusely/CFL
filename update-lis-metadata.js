const fs = require('fs');
const path = require('path');

// Read the Hymnsfinal.txt file
const hymnsFinalPath = path.join(__dirname, 'src', 'data', 'Hymnsfinal.txt');
const lisHymnsPath = path.join(__dirname, 'src', 'data', 'lis-hymns.json');

const hymnsFinalContent = fs.readFileSync(hymnsFinalPath, 'utf8');
const lisHymns = JSON.parse(fs.readFileSync(lisHymnsPath, 'utf8'));

// Function to extract metadata from hymn header
function extractMetadata(header) {
  const metadata = {
    author: 'CFL',
    composer: 'CFL',
    key: '',
    scripture: [],
    year: ''
  };

  // Extract key
  const keyMatch = header.match(/Key\s+([A-G][#b]?)/i);
  if (keyMatch) {
    metadata.key = keyMatch[1];
  }

  // Extract scripture references (only real scripture, not hymn book references)
  const scriptureMatch = header.match(/\(([^)]+)\)/);
  if (scriptureMatch) {
    const ref = scriptureMatch[1];
    // Only include if it looks like a real scripture reference (contains book names, chapters, verses)
    // Exclude GM, PP, TWI, S.S. and other hymn book references
    if (!ref.includes('GM.') && !ref.includes('PP.') && !ref.includes('TWI') && 
        !ref.includes('S.S.') && !ref.includes('V.M.') && !ref.includes('Key') &&
        (ref.includes(':') || ref.includes('Chapter') || ref.includes('Book'))) {
      metadata.scripture = [ref];
    }
  }

  // Extract V.M.KUTS as author/composer
  if (header.includes('V.M.KUTS') || header.includes('V.M. KUTS') || header.includes('V.M.KUSTS')) {
    metadata.author = 'V.M. KUTS';
    metadata.composer = 'V.M. KUTS';
  }

  // Extract year if present (look for 4-digit year)
  const yearMatch = header.match(/(\d{4})/);
  if (yearMatch) {
    metadata.year = yearMatch[1];
  }

  return metadata;
}

// Function to find hymn header in Hymnsfinal.txt
function findHymnHeader(hymnNumber) {
  const lines = hymnsFinalContent.split('\n');
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Look for hymn header pattern: #number. TITLE
    const headerMatch = line.match(new RegExp(`^#${hymnNumber}\\.\\s+(.+)$`));
    if (headerMatch) {
      return headerMatch[1]; // Return the full header after the number
    }
  }
  
  return null;
}

// Update LIS hymns with correct metadata
console.log('🔍 Analyzing LIS hymns and extracting metadata from Hymnsfinal.txt...\n');

let updatedCount = 0;

for (const hymn of lisHymns) {
  const hymnNumber = hymn.number;
  const header = findHymnHeader(hymnNumber);
  
  if (header) {
    console.log(`📝 Hymn #${hymnNumber}: ${hymn.title}`);
    console.log(`   Header: ${header}`);
    
    const metadata = extractMetadata(header);
    
    // Update the hymn with extracted metadata
    hymn.author = metadata.author;
    hymn.composer = metadata.composer;
    hymn.key = metadata.key || hymn.key; // Keep existing key if no new one found
    hymn.scripture = metadata.scripture.length > 0 ? metadata.scripture : hymn.scripture;
    hymn.year = metadata.year || hymn.year;
    
    console.log(`   ✅ Updated: Author=${metadata.author}, Composer=${metadata.composer}, Key=${metadata.key || 'unchanged'}, Scripture=${metadata.scripture.join(', ') || 'unchanged'}, Year=${metadata.year || 'unchanged'}`);
    console.log('');
    
    updatedCount++;
  } else {
    console.log(`❌ Hymn #${hymnNumber}: ${hymn.title} - Header not found in Hymnsfinal.txt`);
  }
}

// Save updated LIS hymns
fs.writeFileSync(lisHymnsPath, JSON.stringify(lisHymns, null, 2));

console.log(`\n🎉 Updated ${updatedCount} LIS hymns with correct metadata!`);
console.log(`📁 Updated file: ${lisHymnsPath}`);
