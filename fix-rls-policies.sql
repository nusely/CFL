-- Fix RLS policies for hymn uploads
-- Run this in your Supabase SQL Editor

-- Temporarily disable RLS for hymns table to allow bulk uploads
ALTER TABLE hymns DISABLE ROW LEVEL SECURITY;

-- Create a more permissive policy for hymns (public read, authenticated write)
ALTER TABLE hymns ENABLE ROW LEVEL SECURITY;

-- Allow public read access to hymns
CREATE POLICY "Hymns are publicly readable" ON hymns FOR SELECT USING (true);

-- Allow authenticated users to insert hymns (for admin uploads)
CREATE POLICY "Authenticated users can insert hymns" ON hymns FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update hymns
CREATE POLICY "Authenticated users can update hymns" ON hymns FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow authenticated users to delete hymns
CREATE POLICY "Authenticated users can delete hymns" ON hymns FOR DELETE USING (auth.role() = 'authenticated');
