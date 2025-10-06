const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Your Supabase credentials
const supabaseUrl = 'https://afqdelwszavqcrzxdbvp.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmcWRlbHdzemF2cWNyenhkYnZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3NDEyNDEsImV4cCI6MjA3NTMxNzI0MX0.LrS06OAaC5EW9STkuMrgggn1lkkWKa8RlNvWfzqmykE';

const supabase = createClient(supabaseUrl, supabaseKey);

// Function to transform TAB hymn data for Supabase
function transformHymnForSupabase(hymn) {
  return {
    title: hymn.title,
    number: hymn.number,
    collection: hymn.collection || 'TAB',
    language: hymn.language || 'Ewe',
    composer: hymn.composer || null,
    year: hymn.year || null,
    themes: hymn.themes || [],
    meter: hymn.meter || null,
    key_signature: hymn.key || null,
    has_audio: hymn.hasAudio || false,
    audio_url: hymn.audioFile ? `https://audio.cflhymns.batistasimons.com/${hymn.audioFile}` : null,
    audio_file_name: hymn.audioFile || null,
    lyrics: hymn.lyrics || {},
    verses: hymn.verses || [],
    chorus: hymn.chorus || null,
    ewe_version_id: null, // Will be set later when we link versions
    english_version_id: null, // Will be set later when we link versions
  };
}

async function uploadTabHymns() {
  try {
    console.log('🚀 Starting TAB hymns upload to Supabase...');
    
    // Read TAB hymns data
    const tabHymnsPath = path.join(__dirname, 'src', 'data', 'tab-hymns.json');
    const tabHymnsData = JSON.parse(fs.readFileSync(tabHymnsPath, 'utf8'));
    
    console.log(`📚 Found ${tabHymnsData.length} TAB hymns to upload`);
    
    // Transform hymns for Supabase
    const transformedHymns = tabHymnsData.map(transformHymnForSupabase);
    
    // Upload in batches of 100 to avoid timeout
    const batchSize = 100;
    let uploadedCount = 0;
    
    for (let i = 0; i < transformedHymns.length; i += batchSize) {
      const batch = transformedHymns.slice(i, i + batchSize);
      
      console.log(`📤 Uploading batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(transformedHymns.length / batchSize)} (${batch.length} hymns)...`);
      
      const { data, error } = await supabase
        .from('hymns')
        .insert(batch);
      
      if (error) {
        console.error('❌ Error uploading batch:', error);
        throw error;
      }
      
      uploadedCount += batch.length;
      console.log(`✅ Uploaded ${uploadedCount}/${transformedHymns.length} hymns`);
    }
    
    console.log('🎉 All TAB hymns uploaded successfully!');
    
    // Verify upload
    const { data: verifyData, error: verifyError } = await supabase
      .from('hymns')
      .select('id, title, number, collection')
      .eq('collection', 'TAB')
      .limit(5);
    
    if (verifyError) {
      console.error('❌ Error verifying upload:', verifyError);
    } else {
      console.log('✅ Upload verification successful!');
      console.log('📋 Sample uploaded TAB hymns:');
      verifyData.forEach(hymn => {
        console.log(`  - ${hymn.collection} #${hymn.number}: ${hymn.title}`);
      });
    }
    
    // Show total counts
    const { data: allHymns, error: countError } = await supabase
      .from('hymns')
      .select('collection');
    
    if (!countError && allHymns) {
      const counts = allHymns.reduce((acc, hymn) => {
        acc[hymn.collection] = (acc[hymn.collection] || 0) + 1;
        return acc;
      }, {});
      
      console.log('\n📊 Total hymns by collection:');
      Object.entries(counts).forEach(([collection, count]) => {
        console.log(`  - ${collection}: ${count} hymns`);
      });
    }
    
  } catch (error) {
    console.error('❌ Upload failed:', error);
    process.exit(1);
  }
}

// Run the upload
uploadTabHymns();
