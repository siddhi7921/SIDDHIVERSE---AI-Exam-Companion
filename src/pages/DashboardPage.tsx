import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { getDailyMotivation, getTestAttempts, getStudyPlans, updateStreak } from '@/db/api';
import type { DailyMotivation, TestAttempt, StudyPlan } from '@/types';
import { BookOpen, FileText, MessageCircle, Trophy, TrendingUp, Calendar, Flame } from 'lucide-react';

export default function DashboardPage() {
  const { profile, user } = useAuth();
  const navigate = useNavigate();
  const [motivation, setMotivation] = useState<DailyMotivation | null>(null);
  const [recentAttempts, setRecentAttempts] = useState<TestAttempt[]>([]);
  const [todayPlan, setTodayPlan] = useState<StudyPlan | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadDashboardData();
      updateStreak(user.id);
    }
  }, [user]);

  const loadDashboardData = async () => {
    try {
      const [motivationData, attemptsData, plansData] = await Promise.all([
        getDailyMotivation(profile?.preferred_language || 'en'),
        getTestAttempts(user!.id),
        getStudyPlans(user!.id),
      ]);

      setMotivation(motivationData);
      setRecentAttempts(attemptsData.slice(0, 5));
      
      const today = new Date().toISOString().split('T')[0];
      const plan = plansData.find(p => p.plan_date === today);
      setTodayPlan(plan || null);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full bg-muted" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32 bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  const examReadiness = profile?.exam_readiness_score || 0;
  const streak = profile?.current_streak || 0;
  const subscriptionActive = profile?.subscription_status === 'active';

  return (
    <div className="space-y-6">
      {/* Motivational Banner */}
      {motivation && (
        <Card className="bg-gradient-card border-none">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="text-4xl">✨</div>
              <div className="flex-1">
                <p className="text-lg font-medium">{motivation.message}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Keep going! You're doing great! 💪
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Exam Readiness</CardTitle>
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{examReadiness}%</div>
            <Progress value={examReadiness} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">
              {examReadiness >= 80 ? 'Excellent!' : examReadiness >= 60 ? 'Good progress' : 'Keep studying!'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
            <Flame className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{streak} Days 🔥</div>
            <p className="text-xs text-muted-foreground mt-2">
              Longest: {profile?.longest_streak || 0} days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Tests Taken</CardTitle>
            <FileText className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recentAttempts.length}</div>
            <p className="text-xs text-muted-foreground mt-2">
              {recentAttempts.length > 0 ? 'Keep practicing!' : 'Take your first test'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Subscription</CardTitle>
            <Trophy className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {subscriptionActive ? '⭐ Premium' : 'Free'}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {subscriptionActive ? 'Active' : 'Upgrade for more features'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Jump into your study session</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <Button
              variant="outline"
              className="h-24 flex-col gap-2"
              onClick={() => navigate('/materials')}
            >
              <BookOpen className="w-6 h-6" />
              <span>Study Materials</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 flex-col gap-2"
              onClick={() => navigate('/tests')}
            >
              <FileText className="w-6 h-6" />
              <span>Mock Tests</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 flex-col gap-2"
              onClick={() => navigate('/tutor')}
            >
              <MessageCircle className="w-6 h-6" />
              <span>AI Tutor</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 flex-col gap-2"
              onClick={() => navigate('/planner')}
            >
              <Calendar className="w-6 h-6" />
              <span>Study Planner</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Today's Study Plan */}
      {todayPlan && (
        <Card>
          <CardHeader>
            <CardTitle>Today's Study Plan</CardTitle>
            <CardDescription>AI-generated personalized plan for you</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {todayPlan.topics.topics.map((topic, index) => (
              <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold shrink-0">
                  {index + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium">{topic.subject}</h4>
                    <Badge variant={topic.priority === 'high' ? 'default' : 'secondary'}>
                      {topic.priority}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{topic.topic}</p>
                  <p className="text-xs text-muted-foreground mt-1">⏱️ {topic.duration}</p>
                </div>
              </div>
            ))}
            <div className="p-4 rounded-lg bg-accent/50 border border-accent">
              <p className="text-sm font-medium mb-1">💡 Exam Tip:</p>
              <p className="text-sm text-muted-foreground">{todayPlan.topics.examTip}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Test Performance */}
      {recentAttempts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Test Performance</CardTitle>
            <CardDescription>Your latest test results</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentAttempts.map((attempt) => (
                <div key={attempt.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium">Test Attempt</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(attempt.completed_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold">{attempt.feedback.percentage.toFixed(1)}%</p>
                    <p className="text-sm text-muted-foreground">
                      {attempt.score} marks
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
