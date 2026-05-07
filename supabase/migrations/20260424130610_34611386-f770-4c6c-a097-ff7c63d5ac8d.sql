
-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles viewable by owner" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Profiles insertable by owner" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Profiles updatable by owner" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Folders
CREATE TABLE public.folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.folders(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_trashed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX folders_user_parent_idx ON public.folders(user_id, parent_id);
ALTER TABLE public.folders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Folders select own" ON public.folders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Folders insert own" ON public.folders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Folders update own" ON public.folders FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Folders delete own" ON public.folders FOR DELETE USING (auth.uid() = user_id);

-- Files
CREATE TABLE public.files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  folder_id UUID REFERENCES public.folders(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  size BIGINT NOT NULL DEFAULT 0,
  mime_type TEXT,
  is_trashed BOOLEAN NOT NULL DEFAULT false,
  share_token UUID UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX files_user_folder_idx ON public.files(user_id, folder_id);
CREATE INDEX files_share_token_idx ON public.files(share_token);
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Files select own" ON public.files FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Files select shared" ON public.files FOR SELECT USING (share_token IS NOT NULL);
CREATE POLICY "Files insert own" ON public.files FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Files update own" ON public.files FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Files delete own" ON public.files FOR DELETE USING (auth.uid() = user_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('drive', 'drive', false);

CREATE POLICY "Drive users read own" ON storage.objects FOR SELECT
  USING (bucket_id = 'drive' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Drive users insert own" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'drive' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Drive users update own" ON storage.objects FOR UPDATE
  USING (bucket_id = 'drive' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Drive users delete own" ON storage.objects FOR DELETE
  USING (bucket_id = 'drive' AND auth.uid()::text = (storage.foldername(name))[1]);
