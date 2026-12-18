-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doubts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_motivations ENABLE ROW LEVEL SECURITY;

-- Helper function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin(uid uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = uid AND p.role = 'admin'::user_role
  );
$$;

-- Profiles policies
CREATE POLICY "Admins have full access to profiles" ON public.profiles
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id)
  WITH CHECK (role IS NOT DISTINCT FROM (SELECT role FROM public.profiles WHERE id = auth.uid()));

-- Public view for shareable profile info
CREATE VIEW public.public_profiles AS
  SELECT id, username, role, exam_readiness_score, current_streak FROM public.profiles;

-- Study materials policies
CREATE POLICY "Users can view their own materials" ON public.study_materials
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own materials" ON public.study_materials
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own materials" ON public.study_materials
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own materials" ON public.study_materials
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins have full access to materials" ON public.study_materials
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- Questions policies
CREATE POLICY "Users can view questions from their materials" ON public.questions
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.study_materials sm
      WHERE sm.id = questions.material_id AND sm.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins have full access to questions" ON public.questions
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- Mock tests policies
CREATE POLICY "Users can view their own tests" ON public.mock_tests
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own tests" ON public.mock_tests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins have full access to tests" ON public.mock_tests
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- Test attempts policies
CREATE POLICY "Users can view their own attempts" ON public.test_attempts
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own attempts" ON public.test_attempts
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins have full access to attempts" ON public.test_attempts
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- Doubts policies
CREATE POLICY "Users can view their own doubts" ON public.doubts
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own doubts" ON public.doubts
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins have full access to doubts" ON public.doubts
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- Achievements policies
CREATE POLICY "Users can view their own achievements" ON public.achievements
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins have full access to achievements" ON public.achievements
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- Study plans policies
CREATE POLICY "Users can view their own plans" ON public.study_plans
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own plans" ON public.study_plans
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own plans" ON public.study_plans
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins have full access to plans" ON public.study_plans
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- Payment receipts policies
CREATE POLICY "Users can view their own receipts" ON public.payment_receipts
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own receipts" ON public.payment_receipts
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins have full access to receipts" ON public.payment_receipts
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- Daily motivations policies (public read)
CREATE POLICY "Anyone can view active motivations" ON public.daily_motivations
  FOR SELECT TO authenticated USING (active = true);

CREATE POLICY "Admins can manage motivations" ON public.daily_motivations
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- Auth trigger to sync users
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  user_count int;
BEGIN
  SELECT COUNT(*) INTO user_count FROM profiles;
  
  INSERT INTO public.profiles (id, email, username, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    CASE WHEN user_count = 0 THEN 'admin'::public.user_role ELSE 'user'::public.user_role END
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_confirmed
  AFTER UPDATE ON auth.users
  FOR EACH ROW
  WHEN (OLD.confirmed_at IS NULL AND NEW.confirmed_at IS NOT NULL)
  EXECUTE FUNCTION handle_new_user();