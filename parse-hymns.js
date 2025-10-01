// Node.js script to parse Hymnsfinal.txt and generate hymns.json
const fs = require('fs');
const path = require('path');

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
  },
  "AMAZING GRACE": {
    author: "John Newton",
    composer: "Traditional",
    themes: ["grace", "salvation"],
    impact: "healing",
    mood: "worship",
    scripture: ["Ephesians 2:8"]
  },
  "HOW GREAT THOU ART": {
    author: "Carl Boberg",
    composer: "Traditional Swedish melody",
    themes: ["creation", "worship"],
    impact: "joy",
    mood: "worship",
    scripture: ["Psalm 8:3-4"]
  },
  "BLESSED ASSURANCE": {
    author: "Fanny Crosby",
    composer: "Phoebe Knapp",
    themes: ["assurance", "salvation"],
    impact: "healing",
    mood: "joy",
    scripture: ["1 John 5:13"]
  },
  "GREAT IS THY FAITHFULNESS": {
    author: "Thomas Chisholm",
    composer: "William Runyan",
    themes: ["faithfulness", "mercy"],
    impact: "healing",
    mood: "worship",
    scripture: ["Lamentations 3:22-23"]
  },
  "IT IS WELL WITH MY SOUL": {
    author: "Horatio Spafford",
    composer: "Philip Bliss",
    themes: ["peace", "comfort"],
    impact: "healing",
    mood: "comfort",
    scripture: ["2 Corinthians 1:3-4"]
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
      const headerMatch = headerLine.match(/#(\d+)\.\s*(.+)/);
      
      if (!headerMatch) return;
      
      const number = headerMatch[1];
      let title = headerMatch[2].trim();
      
      // Extract metadata before cleaning title
      const metadata = {
        gm: null,
        twi: null,
        ss: null,
        key: null
      };
      
      // Extract GM references
      const gmMatch = title.match(/GM\.\s*(\d+)/i);
      if (gmMatch) metadata.gm = gmMatch[1];
      
      // Extract TWI references  
      const twiMatch = title.match(/TWI\s*(\d+)/i);
      if (twiMatch) metadata.twi = twiMatch[1];
      
      // Extract SS references
      const ssMatch = title.match(/SS\.\s*(\d+)/i);
      if (ssMatch) metadata.ss = ssMatch[1];
      
      // Extract key
      const keyMatch = title.match(/KEY\s+([A-G][#b]?[a-z]?)/i);
      if (keyMatch) metadata.key = keyMatch[1];
      
      // Clean up title - remove all metadata references
      title = title.replace(/\s*\([^)]*\)/g, ''); // Remove parentheses content
      title = title.replace(/\s+GM\.\s*\d+.*$/i, '');
      title = title.replace(/\s+TWI\s*\d+.*$/i, '');
      title = title.replace(/\s+SS\.\s*\d+.*$/i, '');
      title = title.replace(/\s+C\.\s*A\.\s*\d+.*$/i, '');
      title = title.replace(/\s+BH\.\d+.*$/i, '');
      title = title.replace(/\s+KEY\s+\w+.*$/i, '');
      title = title.replace(/\s+-\s+.*$/i, ''); // Remove everything after dash
      title = title.trim();
      
      // Use extracted key from metadata
      const key = metadata.key || '';
      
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
      
      // Determine category based on title patterns and content
      let category = "LIS";
      if (title.includes("PRAISE") || title.includes("WORSHIP") || title.includes("GOD IS HERE")) {
        category = "LIS";
      } else if (title.includes("BELIEVE") || title.includes("FAITH") || title.includes("DO YOU BELIEVE")) {
        category = "TAB";
      } else if (title.includes("SEEKING") || title.includes("LOST")) {
        category = "TAB";
      }
      
      // Update themes and impact based on content analysis
      let themes = knownData.themes;
      let impact = knownData.impact;
      
      if (title.includes("PRAISE") || title.includes("WORSHIP")) {
        themes = ["praise", "worship"];
        impact = "joy";
      } else if (title.includes("BELIEVE") || title.includes("FAITH")) {
        themes = ["faith", "belief"];
        impact = "hope";
      } else if (title.includes("SEEKING") || title.includes("LOST")) {
        themes = ["evangelism", "mission"];
        impact = "healing";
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
        themes: themes,
        mood: knownData.mood,
        impact: impact,
        hasChorus: !!chorus,
        audioFile: "",
        year: "",
        language: "English",
        metadata: {
          gm: metadata.gm,
          twi: metadata.twi,
          ss: metadata.ss
        }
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

// Main execution
const inputFile = path.join(__dirname, 'src', 'data', 'Hymnsfinal.txt');
const outputFile = path.join(__dirname, 'src', 'data', 'hymns.json');

console.log('Parsing hymns from:', inputFile);
const hymns = parseHymnsFile(inputFile);

if (hymns.length > 0) {
  console.log(`Parsed ${hymns.length} hymns`);
  writeHymnsToJSON(hymns, outputFile);
} else {
  console.log('No hymns were parsed');
}
