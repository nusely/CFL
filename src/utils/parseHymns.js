// Parser for Hymnsfinal.txt to convert to proper JSON format
import fs from 'fs';
import path from 'path';

// Known hymn metadata for popular hymns
const knownHymns = {
  "GOD IS HERE": {
    author: "CFL",
    composer: "CFL", 
    themes: ["worship", "blessing"],
    impact: "healing",
    mood: "worship",
    scripture: ["Psalm 84:1"]
  },
  "O WORSHIP THE LORD": {
    author: "CFL",
    composer: "CFL",
    themes: ["worship", "holiness"],
    impact: "worship",
    mood: "worship", 
    scripture: ["Psalm 29:2"]
  },
  "SEEKING THE LOST": {
    author: "CFL",
    composer: "CFL",
    themes: ["evangelism", "mission"],
    impact: "healing",
    mood: "worship",
    scripture: ["Luke 19:10"]
  },
  "PRAISE YE THE LORD": {
    author: "CFL", 
    composer: "CFL",
    themes: ["praise", "worship"],
    impact: "joy",
    mood: "joy",
    scripture: ["Psalm 150:1"]
  },
  "HOW EXCELLENT": {
    author: "CFL",
    composer: "CFL", 
    themes: ["praise", "excellence"],
    impact: "worship",
    mood: "worship",
    scripture: ["Psalm 36:7"]
  },
  "DO YOU BELIEVE?": {
    author: "CFL",
    composer: "CFL",
    themes: ["faith", "second coming"],
    impact: "hope", 
    mood: "worship",
    scripture: ["John 14:3"]
  },
  "THE SONG OF MOSES AND THE LAMB": {
    author: "CFL",
    composer: "CFL",
    themes: ["victory", "praise"],
    impact: "joy",
    mood: "joy", 
    scripture: ["Revelation 15:3-4"]
  }
};

function parseHymnsFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const hymns = [];
    const sections = content.split('--------------------------------------------------------------------------------');
    
    sections.forEach((section, index) => {
      if (section.trim().length === 0) return;
      
      const lines = section.trim().split('\n');
      const headerLine = lines[0];
      
      // Extract hymn number and title from header
      const headerMatch = headerLine.match(/#(\d+)\.\s*(.+?)(?:\s+SS\.\s*\d+|\s+C\.\s*A\.\s*\d+|\s+BH\.\d+|\s+KEY\s+\w+)?/i);
      
      if (!headerMatch) return;
      
      const number = headerMatch[1];
      const title = headerMatch[2].trim();
      
      // Extract key from header
      const keyMatch = headerLine.match(/KEY\s+([A-G][#b]?[a-z]?)/i);
      const key = keyMatch ? keyMatch[1] : '';
      
      // Parse verses and chorus
      const verses = [];
      let chorus = null;
      let currentVerse = null;
      let inChorus = false;
      
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        
        if (line.length === 0) continue;
        
        // Check if this is a chorus marker
        if (line.toUpperCase() === 'CHORUS' || line.toUpperCase() === 'CHORUS:') {
          inChorus = true;
          continue;
        }
        
        // Check if this is a verse number
        const verseMatch = line.match(/^(\d+)\.\s*(.+)/);
        if (verseMatch) {
          // Save previous verse if exists
          if (currentVerse) {
            verses.push(currentVerse);
          }
          
          currentVerse = {
            number: parseInt(verseMatch[1]),
            text: verseMatch[2]
          };
          inChorus = false;
          continue;
        }
        
        // If we're in a chorus section
        if (inChorus) {
          if (!chorus) {
            chorus = { text: line };
          } else {
            chorus.text += '\n' + line;
          }
          continue;
        }
        
        // If we have a current verse, add to it
        if (currentVerse) {
          currentVerse.text += '\n' + line;
        }
      }
      
      // Add the last verse
      if (currentVerse) {
        verses.push(currentVerse);
      }
      
      // Get known metadata or use defaults
      const knownData = knownHymns[title.toUpperCase()] || {
        author: "CFL",
        composer: "CFL",
        themes: ["worship"],
        impact: "worship",
        mood: "worship",
        scripture: []
      };
      
      // Determine category based on title patterns
      let category = "LIS";
      if (title.includes("PRAISE") || title.includes("WORSHIP")) {
        category = "LIS";
      } else if (title.includes("BELIEVE") || title.includes("FAITH")) {
        category = "TAB";
      }
      
      const hymn = {
        id: parseInt(number),
        number: number,
        title: title,
        category: category,
        verses: verses,
        chorus: chorus,
        author: knownData.author,
        composer: knownData.composer,
        key: key,
        meter: "",
        scripture: knownData.scripture,
        themes: knownData.themes,
        mood: knownData.mood,
        impact: knownData.impact,
        hasChorus: !!chorus,
        audioFile: "",
        year: "",
        language: "English"
      };
      
      hymns.push(hymn);
    });
    
    return hymns;
  } catch (error) {
    console.error('Error parsing hymns file:', error);
    return [];
  }
}

// Function to write the parsed hymns to JSON
function writeHymnsToJSON(hymns, outputPath) {
  try {
    const jsonContent = JSON.stringify(hymns, null, 2);
    fs.writeFileSync(outputPath, jsonContent, 'utf8');
    console.log(`Successfully wrote ${hymns.length} hymns to ${outputPath}`);
    return true;
  } catch (error) {
    console.error('Error writing hymns JSON:', error);
    return false;
  }
}

export { parseHymnsFile, writeHymnsToJSON };
