-- Create user role enum
CREATE TYPE public.user_role AS ENUM ('user', 'admin');

-- Create subscription status enum
CREATE TYPE public.subscription_status AS ENUM ('inactive', 'pending', 'active', 'expired');

-- Create test difficulty enum
CREATE TYPE public.test_difficulty AS ENUM ('easy', 'medium', 'hard');

-- Create language enum
CREATE TYPE public.language_code AS ENUM ('en', 'bn', 'hi');

-- Create payment receipt status enum
CREATE TYPE public.receipt_status AS ENUM ('pending', 'approved', 'rejected');

-- Profiles table
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  username text UNIQUE NOT NULL,
  role public.user_role NOT NULL DEFAULT 'user'::public.user_role,
  subscription_status public.subscription_status NOT NULL DEFAULT 'inactive'::public.subscription_status,
  subscription_end_date timestamptz,
  exam_readiness_score integer DEFAULT 0 CHECK (exam_readiness_score >= 0 AND exam_readiness_score <= 100),
  current_streak integer DEFAULT 0,
  longest_streak integer DEFAULT 0,
  last_study_date date,
  preferred_language public.language_code DEFAULT 'en'::public.language_code,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Study materials table
CREATE TABLE public.study_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  file_url text NOT NULL,
  file_type text NOT NULL,
  subject text,
  chapter text,
  processed boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Questions table
CREATE TABLE public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id uuid REFERENCES public.study_materials(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  answer_text text NOT NULL,
  marks integer DEFAULT 5,
  difficulty public.test_difficulty DEFAULT 'medium'::public.test_difficulty,
  subject text,
  chapter text,
  created_at timestamptz DEFAULT now()
);

-- Mock tests table
CREATE TABLE public.mock_tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  difficulty public.test_difficulty NOT NULL,
  total_marks integer NOT NULL,
  duration_minutes integer NOT NULL,
  question_ids uuid[] NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Test attempts table
CREATE TABLE public.test_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id uuid REFERENCES public.mock_tests(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  answers jsonb NOT NULL,
  score numeric(5,2),
  feedback jsonb,
  completed_at timestamptz DEFAULT now()
);

-- Doubts/Chat history table
CREATE TABLE public.doubts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  question text NOT NULL,
  answer text,
  language public.language_code DEFAULT 'en'::public.language_code,
  created_at timestamptz DEFAULT now()
);

-- Achievements table
CREATE TABLE public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  achievement_type text NOT NULL,
  title text NOT NULL,
  description text,
  icon text,
  earned_at timestamptz DEFAULT now()
);

-- Study plans table
CREATE TABLE public.study_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_date date NOT NULL,
  topics jsonb NOT NULL,
  completed boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Payment receipts table
CREATE TABLE public.payment_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  receipt_image_url text NOT NULL,
  amount numeric(10,2) NOT NULL,
  status public.receipt_status DEFAULT 'pending'::public.receipt_status,
  admin_notes text,
  submitted_at timestamptz DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES public.profiles(id)
);

-- Daily motivations table
CREATE TABLE public.daily_motivations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text NOT NULL,
  language public.language_code NOT NULL,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX idx_study_materials_user_id ON public.study_materials(user_id);
CREATE INDEX idx_questions_material_id ON public.questions(material_id);
CREATE INDEX idx_mock_tests_user_id ON public.mock_tests(user_id);
CREATE INDEX idx_test_attempts_user_id ON public.test_attempts(user_id);
CREATE INDEX idx_doubts_user_id ON public.doubts(user_id);
CREATE INDEX idx_achievements_user_id ON public.achievements(user_id);
CREATE INDEX idx_study_plans_user_id ON public.study_plans(user_id);
CREATE INDEX idx_payment_receipts_user_id ON public.payment_receipts(user_id);
CREATE INDEX idx_payment_receipts_status ON public.payment_receipts(status);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add trigger to profiles
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert default motivational messages
INSERT INTO public.daily_motivations (message, language) VALUES
  ('Study Smart. Think Deep. Win Exams. 🎯', 'en'),
  ('You are improving every day! 📈', 'en'),
  ('Deep Focus Activated 🧠✨', 'en'),
  ('Consistency is the key to success! 💪', 'en'),
  ('Believe in yourself and keep going! 🌟', 'en'),
  ('স্মার্ট পড়াশোনা করুন। গভীরভাবে চিন্তা করুন। পরীক্ষায় জয়ী হন। 🎯', 'bn'),
  ('আপনি প্রতিদিন উন্নতি করছেন! 📈', 'bn'),
  ('গভীর মনোযোগ সক্রিয় 🧠✨', 'bn'),
  ('स्मार्ट अध्ययन करें। गहराई से सोचें। परीक्षा जीतें। 🎯', 'hi'),
  ('आप हर दिन सुधार कर रहे हैं! 📈', 'hi'),
  ('गहन फोकस सक्रिय 🧠✨', 'hi');