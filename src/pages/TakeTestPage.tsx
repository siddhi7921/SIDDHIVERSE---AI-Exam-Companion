import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/db/supabase';
import type { MockTest, Question } from '@/types';
import { Clock, Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';

export default function TakeTestPage() {
  const { testId } = useParams<{ testId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [test, setTest] = useState<MockTest | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(0);

  useEffect(() => {
    if (testId && user) {
      loadTest();
    }
  }, [testId, user]);

  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            handleSubmit();
            return 0;
          }
          return t - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [timeLeft]);

  const loadTest = async () => {
    try {
      const { data: testData, error: testError } = await supabase
        .from('mock_tests')
        .select('*')
        .eq('id', testId!)
        .single();

      if (testError) throw testError;

      const mockTest = testData as MockTest;

      const { data: questionsData, error: questionsError } = await supabase
        .from('generated_questions')
        .select('*')
        .in('id', mockTest.question_ids);

      if (questionsError) throw questionsError;

      setTest(mockTest);
      setQuestions(questionsData as Question[]);
      setTimeLeft(mockTest.duration_minutes * 60);
    } catch (error) {
      console.error('Failed to load test:', error);
      toast.error('Failed to load test');
      navigate('/tests');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    
    setSubmitting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

      const response = await fetch(`${supabaseUrl}/functions/v1/evaluate_test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          testId: testId,
          answers: answers,
        }),
      });

      if (!response.ok) throw new Error('Failed to submit test');

      const result = await response.json();
      toast.success('Test submitted successfully!');
      navigate(`/tests/${testId}/results/${result.attemptId}`);
    } catch (error) {
      console.error('Submit error:', error);
      toast.error('Failed to submit test');
      setSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = ((currentQuestion + 1) / questions.length) * 100;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!test || questions.length === 0) {
    return (
      <Alert variant="destructive">
        <AlertDescription>Test not found or has no questions.</AlertDescription>
      </Alert>
    );
  }

  const currentQ = questions[currentQuestion];
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{test.title}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Question {currentQuestion + 1} of {questions.length}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Badge variant={timeLeft < 300 ? 'destructive' : 'default'} className="gap-1">
                <Clock className="w-3 h-3" />
                {formatTime(timeLeft)}
              </Badge>
              <Badge variant="outline">
                {answeredCount}/{questions.length} answered
              </Badge>
            </div>
          </div>
          <Progress value={progress} className="mt-4" />
        </CardHeader>
      </Card>

      {/* Question */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Badge>{currentQ.difficulty}</Badge>
                <Badge variant="outline">{currentQ.marks} marks</Badge>
              </div>
              <CardTitle className="text-lg">
                Q{currentQuestion + 1}. {currentQ.question_text}
              </CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={answers[currentQ.id] || ''}
            onChange={(e) => setAnswers({ ...answers, [currentQ.id]: e.target.value })}
            placeholder="Type your answer here..."
            className="min-h-[200px]"
          />

          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
              disabled={currentQuestion === 0}
            >
              Previous
            </Button>

            {currentQuestion < questions.length - 1 ? (
              <Button
                onClick={() => setCurrentQuestion(currentQuestion + 1)}
              >
                Next Question
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Submit Test
                  </>
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Question Navigator */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Question Navigator</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-10 gap-2">
            {questions.map((q, idx) => (
              <Button
                key={q.id}
                variant={currentQuestion === idx ? 'default' : answers[q.id] ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => setCurrentQuestion(idx)}
                className="w-full"
              >
                {idx + 1}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
