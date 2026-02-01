/*
  # Optimize RLS Policies Part 4 - Network, Subscriptions, Workplace

  Continue optimizing RLS policies for network, subscriptions, and workplace tables.
*/

-- Network connections policy
DROP POLICY IF EXISTS "Users can manage their company connections" ON network_connections;

CREATE POLICY "Users can manage their company connections"
  ON network_connections FOR ALL TO authenticated
  USING (
    requester_company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())) OR
    recipient_company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
  )
  WITH CHECK (
    requester_company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
  );

-- Messages policies
DROP POLICY IF EXISTS "Users can view their messages" ON messages;
DROP POLICY IF EXISTS "Users can send messages" ON messages;

CREATE POLICY "Users can view their messages"
  ON messages FOR SELECT TO authenticated
  USING (
    sender_company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())) OR
    recipient_company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
  );

CREATE POLICY "Users can send messages"
  ON messages FOR INSERT TO authenticated
  WITH CHECK (sender_company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Business opportunities policy
DROP POLICY IF EXISTS "Users can manage opportunities in their company" ON business_opportunities;

CREATE POLICY "Users can manage opportunities in their company"
  ON business_opportunities FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Subscriptions policy
DROP POLICY IF EXISTS "Users can view their company subscription" ON subscriptions;

CREATE POLICY "Users can view their company subscription"
  ON subscriptions FOR SELECT TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Subscription payments policy
DROP POLICY IF EXISTS "Users can view their company subscription payments" ON subscription_payments;

CREATE POLICY "Users can view their company subscription payments"
  ON subscription_payments FOR SELECT TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Company settings policies
DROP POLICY IF EXISTS "Users can view their company settings" ON company_settings;
DROP POLICY IF EXISTS "Users can update their company settings" ON company_settings;
DROP POLICY IF EXISTS "Users can insert their company settings" ON company_settings;

CREATE POLICY "Users can view their company settings"
  ON company_settings FOR SELECT TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can update their company settings"
  ON company_settings FOR UPDATE TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can insert their company settings"
  ON company_settings FOR INSERT TO authenticated
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Company modules policy
DROP POLICY IF EXISTS "Users can view their company modules" ON company_modules;

CREATE POLICY "Users can view their company modules"
  ON company_modules FOR SELECT TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Active sessions policies
DROP POLICY IF EXISTS "Users can view their own sessions" ON active_sessions;
DROP POLICY IF EXISTS "Users can insert their own sessions" ON active_sessions;
DROP POLICY IF EXISTS "Users can delete their own sessions" ON active_sessions;

CREATE POLICY "Users can view their own sessions"
  ON active_sessions FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "Users can insert their own sessions"
  ON active_sessions FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Users can delete their own sessions"
  ON active_sessions FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- Workplace teams policy
DROP POLICY IF EXISTS "Users can manage teams in their company" ON workplace_teams;

CREATE POLICY "Users can manage teams in their company"
  ON workplace_teams FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Workplace channels policy
DROP POLICY IF EXISTS "Users can manage channels in their company" ON workplace_channels;

CREATE POLICY "Users can manage channels in their company"
  ON workplace_channels FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Workplace posts policies
DROP POLICY IF EXISTS "Users can view posts in their company" ON workplace_posts;
DROP POLICY IF EXISTS "Users can create posts in their company" ON workplace_posts;
DROP POLICY IF EXISTS "Users can update their own posts" ON workplace_posts;
DROP POLICY IF EXISTS "Users can delete their own posts" ON workplace_posts;

CREATE POLICY "Users can view posts in their company"
  ON workplace_posts FOR SELECT TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can create posts in their company"
  ON workplace_posts FOR INSERT TO authenticated
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())) AND author_id = (select auth.uid()));

CREATE POLICY "Users can update their own posts"
  ON workplace_posts FOR UPDATE TO authenticated
  USING (author_id = (select auth.uid()))
  WITH CHECK (author_id = (select auth.uid()));

CREATE POLICY "Users can delete their own posts"
  ON workplace_posts FOR DELETE TO authenticated
  USING (author_id = (select auth.uid()));

-- Workplace comments policies
DROP POLICY IF EXISTS "Users can view comments on posts in their company" ON workplace_comments;
DROP POLICY IF EXISTS "Users can create comments" ON workplace_comments;
DROP POLICY IF EXISTS "Users can update their own comments" ON workplace_comments;
DROP POLICY IF EXISTS "Users can delete their own comments" ON workplace_comments;

CREATE POLICY "Users can view comments on posts in their company"
  ON workplace_comments FOR SELECT TO authenticated
  USING (
    post_id IN (
      SELECT id FROM workplace_posts WHERE company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
    )
  );

CREATE POLICY "Users can create comments"
  ON workplace_comments FOR INSERT TO authenticated
  WITH CHECK (
    author_id = (select auth.uid()) AND
    post_id IN (
      SELECT id FROM workplace_posts WHERE company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
    )
  );

CREATE POLICY "Users can update their own comments"
  ON workplace_comments FOR UPDATE TO authenticated
  USING (author_id = (select auth.uid()))
  WITH CHECK (author_id = (select auth.uid()));

CREATE POLICY "Users can delete their own comments"
  ON workplace_comments FOR DELETE TO authenticated
  USING (author_id = (select auth.uid()));

-- Workplace reactions policy
DROP POLICY IF EXISTS "Users can manage reactions in their company" ON workplace_reactions;

CREATE POLICY "Users can manage reactions in their company"
  ON workplace_reactions FOR ALL TO authenticated
  USING (
    post_id IN (
      SELECT id FROM workplace_posts WHERE company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
    )
  )
  WITH CHECK (
    user_id = (select auth.uid()) AND
    post_id IN (
      SELECT id FROM workplace_posts WHERE company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
    )
  );

-- Storage usage policy
DROP POLICY IF EXISTS "Users can view their company storage usage" ON storage_usage;

CREATE POLICY "Users can view their company storage usage"
  ON storage_usage FOR SELECT TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));