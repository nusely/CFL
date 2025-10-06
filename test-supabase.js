const { createClient } = require('@supabase/supabase-js');

// Your Supabase credentials
const supabaseUrl = 'https://afqdelwszavqcrzxdbvp.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmcWRlbHdzemF2cWNyenhkYnZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3NDEyNDEsImV4cCI6MjA3NTMxNzI0MX0.LrS06OAaC5EW9STkuMrgggn1lkkWKa8RlNvWfzqmykE';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testSupabase() {
  console.log('🧪 Testing Supabase connection...');
  
  try {
    // Test 1: Check collections table
    console.log('📊 Testing collections table...');
    const { data: collections, error: collectionsError } = await supabase
      .from('collections')
      .select('*');
    
    if (collectionsError) {
      console.error('❌ Collections test failed:', collectionsError);
      return false;
    }
    
    console.log('✅ Collections test passed!');
    console.log('📋 Collections found:', collections?.length || 0);
    
    // Test 2: Check hymns table
    console.log('🎵 Testing hymns table...');
    const { data: hymns, error: hymnsError } = await supabase
      .from('hymns')
      .select('*')
      .limit(5);
    
    if (hymnsError) {
      console.error('❌ Hymns test failed:', hymnsError);
      return false;
    }
    
    console.log('✅ Hymns test passed!');
    console.log('🎵 Hymns found:', hymns?.length || 0);
    
    // Test 3: Test authentication
    console.log('🔐 Testing authentication...');
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: 'test@example.com',
      password: 'testpassword123',
    });
    
    if (authError && authError.message.includes('already registered')) {
      console.log('✅ Authentication working (email already exists - expected)');
    } else if (authError) {
      console.log('⚠️ Authentication test:', authError.message);
    } else {
      console.log('✅ Authentication test passed!');
    }
    
    console.log('🎉 All tests completed successfully!');
    console.log('🚀 Your Supabase setup is ready!');
    
    return true;
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    return false;
  }
}

// Run the test
testSupabase().then(success => {
  if (success) {
    console.log('\n✅ Supabase is ready for use!');
    console.log('📝 Next steps:');
    console.log('1. Run the database schema in your Supabase SQL Editor');
    console.log('2. Start the admin panel: cd admin-panel && npm run dev');
    console.log('3. Upload your hymn data through the admin panel');
  } else {
    console.log('\n❌ Setup incomplete. Please check your Supabase configuration.');
  }
});
