import { supabase } from './supabase';
import type {
  User,
  StudyMaterial,
  Question,
  MockTest,
  TestAttempt,
  Doubt,
  Achievement,
  StudyPlan,
  PaymentReceipt,
  DailyMotivation,
} from '@/types';

// Profile APIs
export const getProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  
  if (error) throw error;
  return data as User | null;
};

export const updateProfile = async (userId: string, updates: Partial<User>) => {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .maybeSingle();
  
  if (error) throw error;
  return data as User;
};

export const getAllUsers = async () => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data as User[] : [];
};

// Study Materials APIs
export const getStudyMaterials = async (userId: string) => {
  const { data, error } = await supabase
    .from('study_materials')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data as StudyMaterial[] : [];
};

export const createStudyMaterial = async (material: Omit<StudyMaterial, 'id' | 'created_at'>) => {
  const { data, error } = await supabase
    .from('study_materials')
    .insert(material)
    .select()
    .maybeSingle();
  
  if (error) throw error;
  return data as StudyMaterial;
};

export const deleteStudyMaterial = async (materialId: string) => {
  const { error } = await supabase
    .from('study_materials')
    .delete()
    .eq('id', materialId);
  
  if (error) throw error;
};

// Questions APIs
export const getQuestionsByMaterial = async (materialId: string) => {
  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .eq('material_id', materialId)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data as Question[] : [];
};

export const getQuestionsByIds = async (questionIds: string[]) => {
  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .in('id', questionIds);
  
  if (error) throw error;
  return Array.isArray(data) ? data as Question[] : [];
};

// Mock Tests APIs
export const getMockTests = async (userId: string) => {
  const { data, error } = await supabase
    .from('mock_tests')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data as MockTest[] : [];
};

export const createMockTest = async (test: Omit<MockTest, 'id' | 'created_at'>) => {
  const { data, error } = await supabase
    .from('mock_tests')
    .insert(test)
    .select()
    .maybeSingle();
  
  if (error) throw error;
  return data as MockTest;
};

export const getMockTestById = async (testId: string) => {
  const { data, error } = await supabase
    .from('mock_tests')
    .select('*')
    .eq('id', testId)
    .maybeSingle();
  
  if (error) throw error;
  return data as MockTest | null;
};

// Test Attempts APIs
export const getTestAttempts = async (userId: string) => {
  const { data, error } = await supabase
    .from('test_attempts')
    .select('*')
    .eq('user_id', userId)
    .order('completed_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data as TestAttempt[] : [];
};

export const getTestAttemptsByTest = async (testId: string) => {
  const { data, error } = await supabase
    .from('test_attempts')
    .select('*')
    .eq('test_id', testId)
    .order('completed_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data as TestAttempt[] : [];
};

// Doubts APIs
export const getDoubts = async (userId: string) => {
  const { data, error } = await supabase
    .from('doubts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  
  if (error) throw error;
  return Array.isArray(data) ? data as Doubt[] : [];
};

export const createDoubt = async (doubt: Omit<Doubt, 'id' | 'created_at'>) => {
  const { data, error } = await supabase
    .from('doubts')
    .insert(doubt)
    .select()
    .maybeSingle();
  
  if (error) throw error;
  return data as Doubt;
};

// Achievements APIs
export const getAchievements = async (userId: string) => {
  const { data, error } = await supabase
    .from('achievements')
    .select('*')
    .eq('user_id', userId)
    .order('earned_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data as Achievement[] : [];
};

// Study Plans APIs
export const getStudyPlans = async (userId: string) => {
  const { data, error } = await supabase
    .from('study_plans')
    .select('*')
    .eq('user_id', userId)
    .order('plan_date', { ascending: false })
    .limit(30);
  
  if (error) throw error;
  return Array.isArray(data) ? data as StudyPlan[] : [];
};

export const getTodayStudyPlan = async (userId: string) => {
  const today = new Date().toISOString().split('T')[0];
  const { data, error } = await supabase
    .from('study_plans')
    .select('*')
    .eq('user_id', userId)
    .eq('plan_date', today)
    .maybeSingle();
  
  if (error) throw error;
  return data as StudyPlan | null;
};

export const markPlanCompleted = async (planId: string) => {
  const { error } = await supabase
    .from('study_plans')
    .update({ completed: true })
    .eq('id', planId);
  
  if (error) throw error;
};

// Payment Receipts APIs
export const getPaymentReceipts = async (userId: string) => {
  const { data, error } = await supabase
    .from('payment_receipts')
    .select('*')
    .eq('user_id', userId)
    .order('submitted_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data as PaymentReceipt[] : [];
};

export const getAllPaymentReceipts = async () => {
  const { data, error } = await supabase
    .from('payment_receipts')
    .select('*, profiles!payment_receipts_user_id_fkey(username, email)')
    .order('submitted_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data : [];
};

export const getPendingReceipts = async () => {
  const { data, error } = await supabase
    .from('payment_receipts')
    .select('*, profiles!payment_receipts_user_id_fkey(username, email)')
    .eq('status', 'pending')
    .order('submitted_at', { ascending: false });
  
  if (error) throw error;
  return Array.isArray(data) ? data : [];
};

export const createPaymentReceipt = async (receipt: Omit<PaymentReceipt, 'id' | 'submitted_at'>) => {
  const { data, error } = await supabase
    .from('payment_receipts')
    .insert(receipt)
    .select()
    .maybeSingle();
  
  if (error) throw error;
  return data as PaymentReceipt;
};

export const updateReceiptStatus = async (
  receiptId: string,
  status: 'approved' | 'rejected',
  adminId: string,
  adminNotes?: string
) => {
  const { data, error } = await supabase
    .from('payment_receipts')
    .update({
      status,
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
      admin_notes: adminNotes || null,
    })
    .eq('id', receiptId)
    .select()
    .maybeSingle();
  
  if (error) throw error;
  
  // If approved, update user subscription
  if (status === 'approved' && data) {
    const receipt = data as PaymentReceipt;
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);
    
    await supabase
      .from('profiles')
      .update({
        subscription_status: 'active',
        subscription_end_date: endDate.toISOString(),
      })
      .eq('id', receipt.user_id);
  }
  
  return data as PaymentReceipt;
};

// Daily Motivations APIs
export const getDailyMotivation = async (language: 'en' | 'bn' | 'hi' = 'en') => {
  const { data, error } = await supabase
    .from('daily_motivations')
    .select('*')
    .eq('language', language)
    .eq('active', true)
    .order('created_at', { ascending: false })
    .limit(10);
  
  if (error) throw error;
  
  const motivations = Array.isArray(data) ? data as DailyMotivation[] : [];
  if (motivations.length === 0) return null;
  
  // Return random motivation
  return motivations[Math.floor(Math.random() * motivations.length)];
};

// Update streak
export const updateStreak = async (userId: string) => {
  const profile = await getProfile(userId);
  if (!profile) return;
  
  const today = new Date().toISOString().split('T')[0];
  const lastStudy = profile.last_study_date;
  
  let newStreak = profile.current_streak;
  
  if (lastStudy) {
    const lastDate = new Date(lastStudy);
    const todayDate = new Date(today);
    const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      // Same day, no change
      return;
    } else if (diffDays === 1) {
      // Consecutive day
      newStreak += 1;
    } else {
      // Streak broken
      newStreak = 1;
    }
  } else {
    newStreak = 1;
  }
  
  const longestStreak = Math.max(profile.longest_streak, newStreak);
  
  await updateProfile(userId, {
    current_streak: newStreak,
    longest_streak: longestStreak,
    last_study_date: today,
  });
  
  // Award achievement for streaks
  if (newStreak === 7) {
    await supabase.from('achievements').insert({
      user_id: userId,
      achievement_type: 'streak',
      title: '7-Day Streak! 🔥',
      description: 'Studied for 7 consecutive days',
      icon: '🔥',
    });
  } else if (newStreak === 30) {
    await supabase.from('achievements').insert({
      user_id: userId,
      achievement_type: 'streak',
      title: '30-Day Streak! 🏆',
      description: 'Studied for 30 consecutive days',
      icon: '🏆',
    });
  }
};
