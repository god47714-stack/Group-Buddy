
-- Action type enum
CREATE TYPE public.action_type AS ENUM ('link_deleted', 'content_filtered', 'user_muted', 'user_unmuted', 'user_banned', 'user_unbanned', 'messages_cleaned', 'mention_all', 'mention_admins');

-- Bot settings per group
CREATE TABLE public.bot_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id BIGINT NOT NULL UNIQUE,
  chat_title TEXT,
  link_deletion_enabled BOOLEAN NOT NULL DEFAULT true,
  content_filter_enabled BOOLEAN NOT NULL DEFAULT true,
  blocked_keywords TEXT[] NOT NULL DEFAULT ARRAY['porn','xxx','sex','nude','naked','adult','nsfw','onlyfans','xvideos','pornhub','xnxx','hentai'],
  link_warning_message TEXT NOT NULL DEFAULT '⚠️ Links are not allowed in this group!',
  content_warning_message TEXT NOT NULL DEFAULT '⚠️ Inappropriate content is not allowed!',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Activity log
CREATE TABLE public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id BIGINT NOT NULL,
  action_type action_type NOT NULL,
  user_id BIGINT,
  username TEXT,
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX idx_activity_logs_chat_id ON public.activity_logs(chat_id);
CREATE INDEX idx_activity_logs_created_at ON public.activity_logs(created_at DESC);
CREATE INDEX idx_activity_logs_action_type ON public.activity_logs(action_type);

-- Enable RLS
ALTER TABLE public.bot_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Public read access for dashboard (no auth needed for this bot dashboard)
CREATE POLICY "Allow public read on bot_settings" ON public.bot_settings FOR SELECT USING (true);
CREATE POLICY "Allow public update on bot_settings" ON public.bot_settings FOR UPDATE USING (true);
CREATE POLICY "Allow public insert on bot_settings" ON public.bot_settings FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read on activity_logs" ON public.activity_logs FOR SELECT USING (true);
CREATE POLICY "Allow public insert on activity_logs" ON public.activity_logs FOR INSERT WITH CHECK (true);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_bot_settings_updated_at
  BEFORE UPDATE ON public.bot_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
