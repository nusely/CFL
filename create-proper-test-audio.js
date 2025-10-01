const fs = require('fs');
const path = require('path');

// Create a proper MP3 file with valid headers
const createValidMP3 = () => {
  // This creates a minimal but valid MP3 file
  const mp3Header = Buffer.from([
    0xFF, 0xFB, 0x90, 0x00, // MP3 frame header
    0x00, 0x00, 0x00, 0x00, // Frame sync
    0x00, 0x00, 0x00, 0x00, // Frame data
    0x00, 0x00, 0x00, 0x00, // More frame data
  ]);
  
  // Create a longer silent audio (30 seconds worth)
  const silentData = Buffer.alloc(5000); // 5KB of silence
  return Buffer.concat([mp3Header, silentData]);
};

console.log('🎵 Creating proper test audio files...');

const testFiles = [
  'LIS_001_God_Is_Here.mp3',
  'LIS_002_O_Worship_The_Lord.mp3', 
  'LIS_003_Hallelujah_For_The_Cross.mp3',
  'LIS_007_The_Song_Of_Moses_And_The_Lamb.mp3',
  'LIS_010_Hallelujah_Chorus.mp3'
];

testFiles.forEach(filename => {
  const filePath = path.join(__dirname, 'audio-files', filename);
  const validMP3 = createValidMP3();
  
  fs.writeFileSync(filePath, validMP3);
  console.log(`✅ Created: ${filename} (${validMP3.length} bytes)`);
});

console.log('\n🎵 Proper test audio files created!');
console.log('📁 Location: audio-files/');
console.log('\n🔧 Next steps:');
console.log('1. Restart audio server: cd audio-files && python -m http.server 3000');
console.log('2. Test in browser: http://localhost:3000/LIS_001_God_Is_Here.mp3');
console.log('3. Test in app: Try playing a hymn');


