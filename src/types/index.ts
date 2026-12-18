export interface Option {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
  withCount?: boolean;
}

export interface User {
  id: string;
  email?: string;
  username: string;
  phone?: string;
  role: 'user' | 'admin';
  subscription_status: 'inactive' | 'pending' | 'active' | 'expired';
  subscription_end_date?: string;
  exam_readiness_score: number;
  current_streak: number;
  longest_streak: number;
  last_study_date?: string;
  preferred_language: 'en' | 'bn' | 'hi';
  created_at: string;
  updated_at: string;
}

export interface StudyMaterial {
  id: string;
  user_id: string;
  title: string;
  file_url: string;
  file_type: string;
  subject?: string;
  chapter?: string;
  processed: boolean;
  created_at: string;
}

export interface Question {
  id: string;
  material_id: string;
  question_text: string;
  answer_text: string;
  marks: number;
  difficulty: 'easy' | 'medium' | 'hard';
  subject?: string;
  chapter?: string;
  created_at: string;
}

export interface MockTest {
  id: string;
  user_id: string;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
  total_marks: number;
  duration_minutes: number;
  question_ids: string[];
  created_at: string;
}

export interface TestAttempt {
  id: string;
  test_id: string;
  user_id: string;
  answers: Record<string, string>;
  score: number;
  feedback: {
    evaluations: Array<{
      questionId: string;
      score: number;
      maxScore: number;
      feedback: string;
    }>;
    percentage: number;
  };
  completed_at: string;
}

export interface Doubt {
  id: string;
  user_id: string;
  question: string;
  answer?: string;
  language: 'en' | 'bn' | 'hi';
  created_at: string;
}

export interface Achievement {
  id: string;
  user_id: string;
  achievement_type: string;
  title: string;
  description?: string;
  icon?: string;
  earned_at: string;
}

export interface StudyPlan {
  id: string;
  user_id: string;
  plan_date: string;
  topics: {
    topics: Array<{
      subject: string;
      topic: string;
      duration: string;
      priority: 'high' | 'medium' | 'low';
      reason: string;
    }>;
    motivationalMessage: string;
    examTip: string;
  };
  completed: boolean;
  created_at: string;
}

export interface PaymentReceipt {
  id: string;
  user_id: string;
  receipt_image_url: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  admin_notes?: string;
  notes?: string;
  confirmation_sent_at?: string;
  submitted_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
}

export interface DailyMotivation {
  id: string;
  message: string;
  language: 'en' | 'bn' | 'hi';
  active: boolean;
  created_at: string;
}
