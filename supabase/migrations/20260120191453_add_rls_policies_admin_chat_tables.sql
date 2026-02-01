/*
  # Ajouter Politiques RLS pour Tables de Chat Admin
  
  ## Tables Concernées
  - admin_chat_rooms
  - admin_chat_members  
  - admin_chat_messages
  
  ## Politiques
  Accès réservé aux administrateurs du portail
*/

-- ============================================================================
-- 1. Admin Chat Rooms
-- ============================================================================

CREATE POLICY "Portal admins can view all chat rooms"
  ON admin_chat_rooms FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

CREATE POLICY "Portal admins can create chat rooms"
  ON admin_chat_rooms FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

CREATE POLICY "Portal admins can update chat rooms"
  ON admin_chat_rooms FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

CREATE POLICY "Portal admins can delete chat rooms"
  ON admin_chat_rooms FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- ============================================================================
-- 2. Admin Chat Members
-- ============================================================================

CREATE POLICY "Portal admins can view all chat members"
  ON admin_chat_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

CREATE POLICY "Portal admins can add chat members"
  ON admin_chat_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

CREATE POLICY "Portal admins can remove chat members"
  ON admin_chat_members FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- ============================================================================
-- 3. Admin Chat Messages
-- ============================================================================

CREATE POLICY "Portal admins can view messages in their rooms"
  ON admin_chat_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_chat_members
      WHERE admin_chat_members.room_id = admin_chat_messages.room_id
        AND admin_chat_members.admin_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
        AND platform_admins.role IN ('super_admin', 'admin')
    )
  );

CREATE POLICY "Portal admins can send messages in their rooms"
  ON admin_chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_chat_members
      WHERE admin_chat_members.room_id = admin_chat_messages.room_id
        AND admin_chat_members.admin_id = auth.uid()
    )
    AND auth.uid() = admin_chat_messages.sender_id
  );

CREATE POLICY "Portal admins can update their own messages"
  ON admin_chat_messages FOR UPDATE
  TO authenticated
  USING (auth.uid() = sender_id)
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Portal admins can delete their own messages"
  ON admin_chat_messages FOR DELETE
  TO authenticated
  USING (
    auth.uid() = sender_id
    OR
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
        AND platform_admins.role = 'super_admin'
    )
  );
