const fs = require('fs');
const path = require('path');

// Create test audio files (placeholder MP3s)
const testAudioFiles = [
  'LIS_001_God_Is_Here.mp3',
  'LIS_002_O_Worship_The_Lord.mp3', 
  'LIS_003_Hallelujah_For_The_Cross.mp3',
  'LIS_007_The_Song_Of_Moses_And_The_Lamb.mp3',
  'LIS_010_Hallelujah_Chorus.mp3'
];

// Create a minimal MP3 header (this creates a valid but silent MP3 file)
const createTestMP3 = () => {
  // Minimal MP3 header for a silent 30-second file
  const header = Buffer.from([
    0xFF, 0xFB, 0x90, 0x00, // MP3 header
    0x00, 0x00, 0x00, 0x00, // Frame sync
    0x00, 0x00, 0x00, 0x00, // Frame data
  ]);
  
  // Create a 30-second silent MP3 (very basic)
  const silentData = Buffer.alloc(1000); // 1KB of silence
  return Buffer.concat([header, silentData]);
};

console.log('🎵 Creating test audio files...');

testAudioFiles.forEach(filename => {
  const filePath = path.join(__dirname, 'audio-files', filename);
  const testMP3 = createTestMP3();
  
  fs.writeFileSync(filePath, testMP3);
  console.log(`✅ Created: ${filename}`);
});

console.log('\n🚀 Test audio files created!');
console.log('📁 Location: audio-files/');
console.log('\n🔧 Next steps:');
console.log('1. cd audio-files');
console.log('2. python -m http.server 3000');
console.log('3. Test URLs: http://localhost:3000/LIS_001_God_Is_Here.mp3');

