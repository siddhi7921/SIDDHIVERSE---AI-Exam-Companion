import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/db/supabase';
import type { TestAttempt, Question, MockTest } from '@/types';
import { Trophy, TrendingUp, CheckCircle, XCircle, Home } from 'lucide-react';
import { toast } from 'sonner';

export default function TestResultsPage() {
  const { testId, attemptId } = useParams<{ testId: string; attemptId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState<TestAttempt | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (attemptId && user) {
      loadResults();
    }
  }, [attemptId, user]);

  const loadResults = async () => {
    try {
      const { data: attemptData, error: attemptError } = await supabase
        .from('test_attempts')
        .select('*')
        .eq('id', attemptId!)
        .single();

      if (attemptError) throw attemptError;

      const testAttempt = attemptData as TestAttempt;

      const { data: testData } = await supabase
        .from('mock_tests')
        .select('question_ids')
        .eq('id', testAttempt.test_id)
        .single();

      if (testData) {
        const mockTest = testData as MockTest;
        const { data: questionsData } = await supabase
          .from('generated_questions')
          .select('*')
          .in('id', mockTest.question_ids);

        if (questionsData) {
          setQuestions(questionsData as Question[]);
        }
      }

      setAttempt(testAttempt);
    } catch (error) {
      console.error('Failed to load results:', error);
      toast.error('Failed to load test results');
      navigate('/tests');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-64 w-full bg-muted" />
        <Skeleton className="h-96 w-full bg-muted" />
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Test results not found</p>
      </div>
    );
  }

  const percentage = attempt.feedback.percentage;
  const getGrade = (pct: number) => {
    if (pct >= 90) return { grade: 'A+', color: 'text-green-500' };
    if (pct >= 80) return { grade: 'A', color: 'text-green-500' };
    if (pct >= 70) return { grade: 'B', color: 'text-blue-500' };
    if (pct >= 60) return { grade: 'C', color: 'text-yellow-500' };
    if (pct >= 50) return { grade: 'D', color: 'text-orange-500' };
    return { grade: 'F', color: 'text-red-500' };
  };

  const { grade, color } = getGrade(percentage);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Results Header */}
      <Card className="bg-gradient-card border-none">
        <CardContent className="p-8">
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center">
                <Trophy className="w-12 h-12 text-primary" />
              </div>
            </div>
            <div>
              <h1 className="text-3xl font-bold mb-2">Test Completed!</h1>
              <p className="text-muted-foreground">
                Completed on {new Date(attempt.completed_at).toLocaleString()}
              </p>
            </div>
            <div className="flex items-center justify-center gap-8">
              <div>
                <p className="text-sm text-muted-foreground">Score</p>
                <p className="text-4xl font-bold">{attempt.score}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Percentage</p>
                <p className={`text-4xl font-bold ${color}`}>{percentage.toFixed(1)}%</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Grade</p>
                <p className={`text-4xl font-bold ${color}`}>{grade}</p>
              </div>
            </div>
            <Progress value={percentage} className="h-3" />
          </div>
        </CardContent>
      </Card>

      {/* Performance Message */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Performance Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-lg">
            {percentage >= 80 ? (
              <>🎉 Excellent work! You have a strong understanding of the material. Keep it up!</>
            ) : percentage >= 60 ? (
              <>👍 Good job! You're on the right track. Review the feedback below to improve further.</>
            ) : (
              <>📚 Keep practicing! Review the concepts and try again. You're improving! 💪</>
            )}
          </p>
        </CardContent>
      </Card>

      {/* Detailed Feedback */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Feedback</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {attempt.feedback.evaluations.map((evaluation, idx) => {
            const question = questions.find(q => q.id === evaluation.questionId);
            const userAnswer = attempt.answers[evaluation.questionId];
            const scorePercentage = (evaluation.score / evaluation.maxScore) * 100;

            return (
              <div key={evaluation.questionId} className="border-b pb-6 last:border-b-0">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="outline">Q{idx + 1}</Badge>
                      {scorePercentage >= 70 ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500" />
                      )}
                    </div>
                    <p className="font-medium">{question?.question_text}</p>
                  </div>
                  <Badge variant={scorePercentage >= 70 ? 'default' : 'destructive'}>
                    {evaluation.score}/{evaluation.maxScore}
                  </Badge>
                </div>

                <div className="space-y-3 text-sm">
                  <div>
                    <p className="font-medium text-muted-foreground mb-1">Your Answer:</p>
                    <p className="p-3 rounded-lg bg-muted">{userAnswer || 'No answer provided'}</p>
                  </div>

                  <div>
                    <p className="font-medium text-muted-foreground mb-1">Expected Answer:</p>
                    <p className="p-3 rounded-lg bg-muted">{question?.answer_text}</p>
                  </div>

                  <div>
                    <p className="font-medium text-muted-foreground mb-1">AI Feedback:</p>
                    <p className="p-3 rounded-lg bg-accent/50">{evaluation.feedback}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex gap-4 justify-center">
        <Button variant="outline" onClick={() => navigate('/tests')}>
          <Home className="w-4 h-4 mr-2" />
          Back to Tests
        </Button>
        <Button onClick={() => navigate('/dashboard')}>
          Go to Dashboard
        </Button>
      </div>
    </div>
  );
}
