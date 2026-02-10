
-- Add new action types to the enum
ALTER TYPE public.action_type ADD VALUE IF NOT EXISTS 'user_warned';
ALTER TYPE public.action_type ADD VALUE IF NOT EXISTS 'warn_reset';

-- Create warnings table
CREATE TABLE public.warnings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  chat_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  warned_by BIGINT,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.warnings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public insert on warnings" ON public.warnings FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read on warnings" ON public.warnings FOR SELECT USING (true);
CREATE POLICY "Allow public delete on warnings" ON public.warnings FOR DELETE USING (true);

-- Add new columns to bot_settings
ALTER TABLE public.bot_settings
  ADD COLUMN IF NOT EXISTS warn_limit INTEGER NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS warn_action TEXT NOT NULL DEFAULT 'ban',
  ADD COLUMN IF NOT EXISTS welcome_message TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS goodbye_message TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS welcome_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS anti_spam_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS flood_limit INTEGER NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS flood_time_window INTEGER NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS caps_lock_limit INTEGER NOT NULL DEFAULT 70,
  ADD COLUMN IF NOT EXISTS forward_blocking BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS link_whitelist TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
