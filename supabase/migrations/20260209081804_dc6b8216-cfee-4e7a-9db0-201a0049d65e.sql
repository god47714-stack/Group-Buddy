
CREATE TABLE public.group_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  chat_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  first_name TEXT,
  username TEXT,
  last_seen TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(chat_id, user_id)
);

CREATE INDEX idx_group_members_chat ON public.group_members(chat_id);

ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;

-- Public read for edge functions using service role
CREATE POLICY "Service role full access" ON public.group_members FOR ALL USING (true) WITH CHECK (true);
