-- Wymagaj birth_date w metadanych rejestracji; bez domyślnej daty urodzenia.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_display_name TEXT;
  v_birth_date DATE;
BEGIN
  v_display_name := NULLIF(TRIM(NEW.raw_user_meta_data->>'display_name'), '');
  v_birth_date := NULLIF(NEW.raw_user_meta_data->>'birth_date', '')::date;

  IF v_display_name IS NULL THEN
    RAISE EXCEPTION 'display_name is required in user metadata';
  END IF;

  IF v_birth_date IS NULL THEN
    RAISE EXCEPTION 'birth_date is required in user metadata';
  END IF;

  IF v_birth_date > (CURRENT_DATE - INTERVAL '18 years') THEN
    RAISE EXCEPTION 'User must be at least 18 years old';
  END IF;

  INSERT INTO public.profiles (id, display_name, birth_date)
  VALUES (NEW.id, v_display_name, v_birth_date);

  RETURN NEW;
END;
$$;
