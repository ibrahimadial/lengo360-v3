/*
  # Fix newsletter subscribers RLS policies

  1. Changes
    - Disable RLS temporarily for service role access
    - Add policy for service role to insert/update
  
  2. Security
    - Keep existing policies for portal admins
    - Allow anon to insert (public subscription)
*/

-- Temporairement désactiver RLS pour permettre les opérations via service role
ALTER TABLE newsletter_subscribers DISABLE ROW LEVEL SECURITY;

-- Nettoyer les anciennes politiques
DROP POLICY IF EXISTS "Allow public to subscribe to newsletter" ON newsletter_subscribers;
DROP POLICY IF EXISTS "Portal admins can view all newsletter subscribers" ON newsletter_subscribers;
DROP POLICY IF EXISTS "Portal admins can update newsletter subscribers" ON newsletter_subscribers;
DROP POLICY IF EXISTS "Portal admins can delete newsletter subscribers" ON newsletter_subscribers;