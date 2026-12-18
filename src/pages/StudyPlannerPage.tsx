import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { getStudyPlans, getTodayStudyPlan } from '@/db/api';
import { supabase } from '@/db/supabase';
import type { StudyPlan } from '@/types';
import { Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

export default function StudyPlannerPage() {
  const { user } = useAuth();
  const [todayPlan, setTodayPlan] = useState<StudyPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (user) {
      loadTodayPlan();
    }
  }, [user]);

  const loadTodayPlan = async () => {
    try {
      const plan = await getTodayStudyPlan(user!.id);
      setTodayPlan(plan);
    } catch (error) {
      console.error('Failed to load plan:', error);
    } finally {
      setLoading(false);
    }
  };

  const generatePlan = async () => {
    setGenerating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      
      const response = await fetch(`${supabaseUrl}/functions/v1/generate_study_plan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to generate plan');

      const result = await response.json();
      setTodayPlan(result.plan);
      toast.success('Study plan generated!');
    } catch (error) {
      console.error('Generate plan error:', error);
      toast.error('Failed to generate study plan');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return <Skeleton className="h-96 w-full bg-muted" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Study Planner</h1>
          <p className="text-muted-foreground mt-1">AI-generated personalized study plans</p>
        </div>
        <Button onClick={generatePlan} disabled={generating}>
          {generating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              Generate Today's Plan
            </>
          )}
        </Button>
      </div>

      {!todayPlan ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">No plan for today yet</p>
            <Button onClick={generatePlan} disabled={generating}>
              <Sparkles className="mr-2 h-4 w-4" />
              Generate Plan
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Today's Study Plan</CardTitle>
              <CardDescription>
                {new Date(todayPlan.plan_date).toLocaleDateString()}
              </CardDescription>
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
                    <p className="text-xs text-muted-foreground mt-1">{topic.reason}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Motivational Message</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg">{todayPlan.topics.motivationalMessage}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>💡 Exam Tip</CardTitle>
            </CardHeader>
            <CardContent>
              <p>{todayPlan.topics.examTip}</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
