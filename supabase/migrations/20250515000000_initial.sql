-- BeerMate initial schema
CREATE EXTENSION IF NOT EXISTS postgis;

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  bio TEXT DEFAULT '',
  avatar_path TEXT,
  birth_date DATE NOT NULL,
  location GEOGRAPHY(POINT, 4326),
  search_radius_km INTEGER NOT NULL DEFAULT 10 CHECK (search_radius_km BETWEEN 5 AND 50),
  is_discoverable BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT profiles_age_18 CHECK (birth_date <= (CURRENT_DATE - INTERVAL '18 years'))
);

CREATE INDEX profiles_location_idx ON public.profiles USING GIST (location);
CREATE INDEX profiles_discoverable_idx ON public.profiles (is_discoverable) WHERE is_discoverable = true;

-- Swipes
CREATE TABLE public.swipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  swiper_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  swiped_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  liked BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (swiper_id, swiped_id),
  CONSTRAINT swipes_no_self CHECK (swiper_id <> swiped_id)
);

CREATE INDEX swipes_swiper_idx ON public.swipes (swiper_id);
CREATE INDEX swipes_swiped_idx ON public.swipes (swiped_id);

-- Matches
CREATE TABLE public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_b UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_a, user_b),
  CONSTRAINT matches_ordered CHECK (user_a < user_b)
);

CREATE INDEX matches_user_a_idx ON public.matches (user_a);
CREATE INDEX matches_user_b_idx ON public.matches (user_b);

-- Messages (text only)
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(body) > 0 AND char_length(body) <= 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX messages_match_idx ON public.messages (match_id, created_at);

-- Reviews
CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT DEFAULT '' CHECK (char_length(comment) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (reviewer_id, reviewee_id),
  CONSTRAINT reviews_no_self CHECK (reviewer_id <> reviewee_id)
);

CREATE INDEX reviews_reviewee_idx ON public.reviews (reviewee_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, birth_date)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
    COALESCE((NEW.raw_user_meta_data->>'birth_date')::date, '2000-01-01'::date)
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Block image URLs in messages
CREATE OR REPLACE FUNCTION public.messages_text_only()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.body ~* '(https?://|data:image|\.png|\.jpg|\.jpeg|\.gif|\.webp)' THEN
    RAISE EXCEPTION 'Only plain text messages are allowed';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER messages_text_only_trigger
  BEFORE INSERT OR UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.messages_text_only();

-- RPC: get discover candidates
CREATE OR REPLACE FUNCTION public.get_discover_candidates(p_limit INTEGER DEFAULT 20)
RETURNS TABLE (
  id UUID,
  display_name TEXT,
  bio TEXT,
  avatar_path TEXT,
  birth_date DATE,
  distance_m DOUBLE PRECISION,
  avg_rating NUMERIC,
  review_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_location GEOGRAPHY;
  v_radius_km INTEGER;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT p.location, p.search_radius_km
  INTO v_location, v_radius_km
  FROM public.profiles p
  WHERE p.id = v_user_id AND p.is_discoverable = true;

  IF v_location IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.display_name,
    p.bio,
    p.avatar_path,
    p.birth_date,
    ST_Distance(p.location, v_location)::double precision AS distance_m,
    COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0) AS avg_rating,
    COUNT(r.id)::bigint AS review_count
  FROM public.profiles p
  LEFT JOIN public.reviews r ON r.reviewee_id = p.id
  WHERE p.id <> v_user_id
    AND p.is_discoverable = true
    AND p.location IS NOT NULL
    AND ST_DWithin(p.location, v_location, (v_radius_km * 1000)::double precision)
    AND NOT EXISTS (
      SELECT 1 FROM public.swipes s
      WHERE s.swiper_id = v_user_id AND s.swiped_id = p.id
    )
  GROUP BY p.id, p.display_name, p.bio, p.avatar_path, p.birth_date, p.location
  ORDER BY distance_m ASC
  LIMIT p_limit;
END;
$$;

-- RPC: record swipe
CREATE OR REPLACE FUNCTION public.record_swipe(p_swiped_id UUID, p_liked BOOLEAN)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_user_a UUID;
  v_user_b UUID;
  v_match_id UUID;
  v_other_liked BOOLEAN;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_swiped_id = v_user_id THEN
    RAISE EXCEPTION 'Cannot swipe yourself';
  END IF;

  INSERT INTO public.swipes (swiper_id, swiped_id, liked)
  VALUES (v_user_id, p_swiped_id, p_liked)
  ON CONFLICT (swiper_id, swiped_id) DO UPDATE SET liked = EXCLUDED.liked;

  IF NOT p_liked THEN
    RETURN jsonb_build_object('matched', false);
  END IF;

  SELECT liked INTO v_other_liked
  FROM public.swipes
  WHERE swiper_id = p_swiped_id AND swiped_id = v_user_id;

  IF v_other_liked IS DISTINCT FROM true THEN
    RETURN jsonb_build_object('matched', false);
  END IF;

  IF v_user_id < p_swiped_id THEN
    v_user_a := v_user_id;
    v_user_b := p_swiped_id;
  ELSE
    v_user_a := p_swiped_id;
    v_user_b := v_user_id;
  END IF;

  INSERT INTO public.matches (user_a, user_b)
  VALUES (v_user_a, v_user_b)
  ON CONFLICT (user_a, user_b) DO NOTHING
  RETURNING id INTO v_match_id;

  IF v_match_id IS NULL THEN
    SELECT m.id INTO v_match_id
    FROM public.matches m
    WHERE m.user_a = v_user_a AND m.user_b = v_user_b;
  END IF;

  RETURN jsonb_build_object('matched', true, 'match_id', v_match_id);
END;
$$;

-- RPC: update location
CREATE OR REPLACE FUNCTION public.update_location(p_lat DOUBLE PRECISION, p_lng DOUBLE PRECISION)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  UPDATE public.profiles
  SET
    location = ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
    is_discoverable = true
  WHERE id = auth.uid();
END;
$$;

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.swipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY profiles_select ON public.profiles FOR SELECT USING (true);
CREATE POLICY profiles_update ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY profiles_insert ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Swipes policies
CREATE POLICY swipes_select ON public.swipes FOR SELECT USING (auth.uid() = swiper_id);
CREATE POLICY swipes_insert ON public.swipes FOR INSERT WITH CHECK (auth.uid() = swiper_id);

-- Matches policies
CREATE POLICY matches_select ON public.matches
  FOR SELECT USING (auth.uid() = user_a OR auth.uid() = user_b);

-- Messages policies
CREATE POLICY messages_select ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.id = match_id AND (m.user_a = auth.uid() OR m.user_b = auth.uid())
    )
  );

CREATE POLICY messages_insert ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.id = match_id AND (m.user_a = auth.uid() OR m.user_b = auth.uid())
    )
  );

-- Reviews policies
CREATE POLICY reviews_select ON public.reviews FOR SELECT USING (true);

CREATE POLICY reviews_insert ON public.reviews
  FOR INSERT WITH CHECK (
    reviewer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.matches m
      WHERE (m.user_a = reviewer_id AND m.user_b = reviewee_id)
         OR (m.user_b = reviewer_id AND m.user_a = reviewee_id)
    )
  );

-- Storage bucket for avatars
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY avatars_public_read ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY avatars_upload_own ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY avatars_update_own ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Realtime for messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
