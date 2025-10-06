const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://afqdelwszavqcrzxdbvp.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmcWRlbHdzemF2cWNyenhkYnZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3NDEyNDEsImV4cCI6MjA3NTMxNzI0MX0.LrS06OAaC5EW9STkuMrgggn1lkkWKa8RlNvWfzqmykE';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkHymns() {
  console.log('🔍 Checking hymns in Supabase...\n');
  
  // Get all hymns
  const { data: hymns, error } = await supabase
    .from('hymns')
    .select('*')
    .order('collection', { ascending: true })
    .order('number', { ascending: true });

  if (error) {
    console.error('❌ Error:', error);
    return;
  }

  console.log(`📊 Total hymns: ${hymns.length}`);
  
  // Group by collection
  const byCollection = hymns.reduce((acc, hymn) => {
    acc[hymn.collection] = (acc[hymn.collection] || 0) + 1;
    return acc;
  }, {});
  
  console.log('\n📚 By Collection:');
  Object.entries(byCollection).forEach(([collection, count]) => {
    console.log(`  - ${collection}: ${count} hymns`);
  });
  
  // Check for duplicates
  const numbers = hymns.map(h => `${h.collection}-${h.number}`);
  const uniqueNumbers = new Set(numbers);
  const duplicateCount = numbers.length - uniqueNumbers.size;
  
  if (duplicateCount > 0) {
    console.log(`\n⚠️ Found ${duplicateCount} duplicate hymn numbers!`);
    
    // Find duplicates
    const seen = new Set();
    const duplicates = [];
    numbers.forEach((num, idx) => {
      if (seen.has(num)) {
        duplicates.push({ num, hymn: hymns[idx] });
      }
      seen.add(num);
    });
    
    console.log('\nDuplicates:');
    duplicates.forEach(({ num, hymn }) => {
      console.log(`  - ${num}: "${hymn.title}" (ID: ${hymn.id})`);
    });
  } else {
    console.log('\n✅ No duplicate hymn numbers found');
  }
  
  // Check IDs
  const ids = hymns.map(h => h.id);
  const uniqueIds = new Set(ids);
  
  if (ids.length !== uniqueIds.size) {
    console.log('\n⚠️ Found duplicate IDs!');
  } else {
    console.log('✅ All IDs are unique');
  }
  
  // Show last 10 hymns added
  console.log('\n📝 Last 10 hymns added:');
  const sorted = [...hymns].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  sorted.slice(0, 10).forEach(hymn => {
    console.log(`  - ${hymn.collection} #${hymn.number}: "${hymn.title}"`);
  });
}

checkHymns();
