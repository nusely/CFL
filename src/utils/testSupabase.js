import { supabase } from '../config/supabase';

// Test Supabase connection
export const testSupabaseConnection = async () => {
  try {
    console.log('🧪 Testing Supabase connection...');
    
    // Test 1: Check if we can connect
    const { data, error } = await supabase
      .from('collections')
      .select('*')
      .limit(1);

    if (error) {
      console.error('❌ Supabase connection failed:', error);
      return false;
    }

    console.log('✅ Supabase connection successful!');
    console.log('📊 Collections data:', data);
    return true;
  } catch (error) {
    console.error('❌ Supabase test error:', error);
    return false;
  }
};

// Test authentication
export const testAuthentication = async () => {
  try {
    console.log('🧪 Testing authentication...');
    
    // Test sign up (this will fail if email already exists, which is expected)
    const { data, error } = await supabase.auth.signUp({
      email: 'test@example.com',
      password: 'testpassword123',
    });

    if (error && error.message.includes('already registered')) {
      console.log('✅ Authentication working (email already exists - expected)');
      return true;
    }

    if (error) {
      console.error('❌ Authentication test failed:', error);
      return false;
    }

    console.log('✅ Authentication test successful!');
    return true;
  } catch (error) {
    console.error('❌ Authentication test error:', error);
    return false;
  }
};

// Test hymn operations
export const testHymnOperations = async () => {
  try {
    console.log('🧪 Testing hymn operations...');
    
    // Test getting hymns
    const { data, error } = await supabase
      .from('hymns')
      .select('*')
      .limit(5);

    if (error) {
      console.error('❌ Hymn operations test failed:', error);
      return false;
    }

    console.log('✅ Hymn operations test successful!');
    console.log('📊 Hymns found:', data?.length || 0);
    return true;
  } catch (error) {
    console.error('❌ Hymn operations test error:', error);
    return false;
  }
};

// Run all tests
export const runAllTests = async () => {
  console.log('🚀 Running Supabase tests...');
  
  const connectionTest = await testSupabaseConnection();
  const authTest = await testAuthentication();
  const hymnTest = await testHymnOperations();
  
  const allPassed = connectionTest && authTest && hymnTest;
  
  if (allPassed) {
    console.log('🎉 All tests passed! Supabase is ready to use.');
  } else {
    console.log('⚠️ Some tests failed. Check the logs above.');
  }
  
  return allPassed;
};
