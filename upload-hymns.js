const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Your Supabase credentials
const supabaseUrl = 'https://afqdelwszavqcrzxdbvp.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmcWRlbHdzemF2cWNyenhkYnZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3NDEyNDEsImV4cCI6MjA3NTMxNzI0MX0.LrS06OAaC5EW9STkuMrgggn1lkkWKa8RlNvWfzqmykE';

const supabase = createClient(supabaseUrl, supabaseKey);

// Function to transform LIS hymn data for Supabase
function transformHymnForSupabase(hymn) {
  return {
    title: hymn.title,
    number: hymn.number,
    collection: hymn.collection || 'LIS',
    language: hymn.language || 'English',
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
    ewe_version_id: null, // Will be set later when we link Ewe versions
    english_version_id: null, // Will be set later when we link English versions
  };
}

async function uploadHymns() {
  try {
    console.log('🚀 Starting hymn upload to Supabase...');
    
    // Read LIS hymns data
    const lisHymnsPath = path.join(__dirname, 'src', 'data', 'lis-hymns.json');
    const lisHymnsData = JSON.parse(fs.readFileSync(lisHymnsPath, 'utf8'));
    
    console.log(`📚 Found ${lisHymnsData.length} LIS hymns to upload`);
    
    // Transform hymns for Supabase
    const transformedHymns = lisHymnsData.map(transformHymnForSupabase);
    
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
    
    console.log('🎉 All hymns uploaded successfully!');
    
    // Verify upload
    const { data: verifyData, error: verifyError } = await supabase
      .from('hymns')
      .select('id, title, number, collection')
      .limit(5);
    
    if (verifyError) {
      console.error('❌ Error verifying upload:', verifyError);
    } else {
      console.log('✅ Upload verification successful!');
      console.log('📋 Sample uploaded hymns:');
      verifyData.forEach(hymn => {
        console.log(`  - ${hymn.collection} #${hymn.number}: ${hymn.title}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Upload failed:', error);
    process.exit(1);
  }
}

// Run the upload
uploadHymns();
