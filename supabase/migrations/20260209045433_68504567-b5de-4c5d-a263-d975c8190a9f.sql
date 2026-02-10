
-- Bot admins table (super admins who can manage the bot itself)
CREATE TABLE public.bot_admins (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE,
  added_by BIGINT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.bot_admins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on bot_admins" ON public.bot_admins FOR SELECT USING (true);
CREATE POLICY "Allow public insert on bot_admins" ON public.bot_admins FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public delete on bot_admins" ON public.bot_admins FOR DELETE USING (true);

-- Authorized groups table
CREATE TABLE public.authorized_groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id TEXT NOT NULL UNIQUE,
  added_by TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.authorized_groups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on authorized_groups" ON public.authorized_groups FOR SELECT USING (true);
CREATE POLICY "Allow public insert on authorized_groups" ON public.authorized_groups FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public delete on authorized_groups" ON public.authorized_groups FOR DELETE USING (true);

-- Sessions table for slot/check mode
CREATE TABLE public.sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  check_mode BOOLEAN NOT NULL DEFAULT false,
  links JSONB NOT NULL DEFAULT '[]'::jsonb,
  sr_list JSONB NOT NULL DEFAULT '[]'::jsonb,
  scam_list JSONB NOT NULL DEFAULT '[]'::jsonb,
  check_pass JSONB NOT NULL DEFAULT '[]'::jsonb,
  started_by BIGINT,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  ended_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on sessions" ON public.sessions FOR SELECT USING (true);
CREATE POLICY "Allow public insert on sessions" ON public.sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on sessions" ON public.sessions FOR UPDATE USING (true);

-- Stored messages for bulk cleanup
CREATE TABLE public.stored_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  chat_id TEXT NOT NULL,
  message_id BIGINT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.stored_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on stored_messages" ON public.stored_messages FOR SELECT USING (true);
CREATE POLICY "Allow public insert on stored_messages" ON public.stored_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public delete on stored_messages" ON public.stored_messages FOR DELETE USING (true);
