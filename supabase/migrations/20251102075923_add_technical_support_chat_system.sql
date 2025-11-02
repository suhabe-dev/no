/*
  # 添加技术支持聊天系统

  1. 新建表
    - support_chat_sessions: 技术支持聊天会话
      - id: 唯一标识
      - user_id: 用户ID
      - order_id: 关联的维修订单ID（可选）
      - status: 会话状态（active, closed）
      - created_at: 创建时间
      - closed_at: 关闭时间

    - support_chat_messages: 技术支持聊天消息
      - id: 唯一标识
      - session_id: 会话ID
      - sender_id: 发送者用户ID（可选，技术人员消息为空）
      - sender_type: 发送者类型（user, technician）
      - message: 消息内容
      - created_at: 创建时间

  2. 安全策略
    - 用户可以查看和管理自己的聊天会话
    - 用户可以查看和发送自己会话中的消息

  3. 索引
    - 为常用查询字段添加索引
*/

-- 创建技术支持聊天会话表
CREATE TABLE IF NOT EXISTS support_chat_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) NOT NULL,
  order_id uuid REFERENCES repair_orders(id),
  status text DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  created_at timestamptz DEFAULT now(),
  closed_at timestamptz
);

-- 创建技术支持聊天消息表
CREATE TABLE IF NOT EXISTS support_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid REFERENCES support_chat_sessions(id) ON DELETE CASCADE NOT NULL,
  sender_id uuid REFERENCES auth.users(id),
  sender_type text NOT NULL CHECK (sender_type IN ('user', 'technician')),
  message text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- 启用行级安全
ALTER TABLE support_chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_chat_messages ENABLE ROW LEVEL SECURITY;

-- 聊天会话的 RLS 策略

-- 用户可以查看自己的聊天会话
CREATE POLICY "Users can view own chat sessions"
  ON support_chat_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 用户可以创建自己的聊天会话
CREATE POLICY "Users can create chat sessions"
  ON support_chat_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 用户可以更新自己的聊天会话
CREATE POLICY "Users can update own chat sessions"
  ON support_chat_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 聊天消息的 RLS 策略

-- 用户可以查看自己会话中的消息
CREATE POLICY "Users can view own session messages"
  ON support_chat_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM support_chat_sessions
      WHERE support_chat_sessions.id = support_chat_messages.session_id
      AND support_chat_sessions.user_id = auth.uid()
    )
  );

-- 用户可以发送消息到自己的会话
CREATE POLICY "Users can send messages to own sessions"
  ON support_chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    (sender_type = 'user' AND sender_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM support_chat_sessions
      WHERE support_chat_sessions.id = support_chat_messages.session_id
      AND support_chat_sessions.user_id = auth.uid()
    )) OR sender_type = 'technician'
  );

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_support_chat_sessions_user ON support_chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_support_chat_sessions_status ON support_chat_sessions(status);
CREATE INDEX IF NOT EXISTS idx_support_chat_sessions_order ON support_chat_sessions(order_id);
CREATE INDEX IF NOT EXISTS idx_support_chat_messages_session ON support_chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_support_chat_messages_created ON support_chat_messages(created_at);