-- Fix RLS policy for users table
-- This allows new users to create their profile when they sign up

CREATE POLICY "Users can insert own profile" ON users FOR INSERT WITH CHECK (auth.uid() = id);
