import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getMockTests, getStudyMaterials } from '@/db/api';
import { supabase } from '@/db/supabase';
import type { MockTest, StudyMaterial } from '@/types';
import { FileText, Clock, Target, Loader2, Plus, Play } from 'lucide-react';
import { toast } from 'sonner';

export default function MockTestsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tests, setTests] = useState<MockTest[]>([]);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<string>('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [questionCount, setQuestionCount] = useState<number>(10);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    try {
      const [testsData, materialsData] = await Promise.all([
        getMockTests(user!.id),
        getStudyMaterials(user!.id),
      ]);
      setTests(testsData);
      setMaterials(materialsData.filter(m => m.processed));
    } catch (error) {
      console.error('Failed to load data:', error);
      toast.error('Failed to load mock tests');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateTest = async () => {
    if (!selectedMaterial) {
      toast.error('Please select study material');
      return;
    }

    setGenerating(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

      const response = await fetch(`${supabaseUrl}/functions/v1/generate_mock_test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          materialId: selectedMaterial,
          difficulty,
          questionCount,
        }),
      });

      if (!response.ok) throw new Error('Failed to generate test');

      const result = await response.json();
      toast.success('Mock test generated successfully!');
      loadData();
    } catch (error) {
      console.error('Generate test error:', error);
      toast.error('Failed to generate mock test');
    } finally {
      setGenerating(false);
    }
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'easy': return 'bg-green-500/10 text-green-500';
      case 'medium': return 'bg-yellow-500/10 text-yellow-500';
      case 'hard': return 'bg-red-500/10 text-red-500';
      default: return 'bg-muted';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-64 w-full bg-muted" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-48 bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Mock Tests</h1>
        <p className="text-muted-foreground mt-1">
          Take AI-generated mock tests based on your study materials
        </p>
      </div>

      {/* Generate New Test */}
      <Card>
        <CardHeader>
          <CardTitle>Generate New Mock Test</CardTitle>
          <CardDescription>
            Create a custom test from your uploaded study materials
          </CardDescription>
        </CardHeader>
        <CardContent>
          {materials.length === 0 ? (
            <Alert>
              <AlertDescription>
                No processed study materials available. Please upload and process materials first.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Study Material</label>
                  <Select value={selectedMaterial} onValueChange={setSelectedMaterial}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select material" />
                    </SelectTrigger>
                    <SelectContent>
                      {materials.map((material) => (
                        <SelectItem key={material.id} value={material.id}>
                          {material.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Difficulty</label>
                  <Select value={difficulty} onValueChange={(v: any) => setDifficulty(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">Easy</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="hard">Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Questions</label>
                  <Select value={questionCount.toString()} onValueChange={(v) => setQuestionCount(parseInt(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 Questions</SelectItem>
                      <SelectItem value="10">10 Questions</SelectItem>
                      <SelectItem value="15">15 Questions</SelectItem>
                      <SelectItem value="20">20 Questions</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button onClick={handleGenerateTest} disabled={generating || !selectedMaterial}>
                {generating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating Test...
                  </>
                ) : (
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    Generate Mock Test
                  </>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Available Tests */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Available Tests</h2>
        {tests.length === 0 ? (
          <Alert>
            <AlertDescription>
              No mock tests available yet. Generate your first test above!
            </AlertDescription>
          </Alert>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {tests.map((test) => (
              <Card key={test.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg truncate">{test.title}</CardTitle>
                      <CardDescription className="mt-1">
                        Created {new Date(test.created_at).toLocaleDateString()}
                      </CardDescription>
                    </div>
                    <FileText className="w-5 h-5 text-muted-foreground shrink-0 ml-2" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={getDifficultyColor(test.difficulty)}>
                      {test.difficulty}
                    </Badge>
                    <Badge variant="outline" className="gap-1">
                      <Target className="w-3 h-3" />
                      {test.total_marks} marks
                    </Badge>
                    <Badge variant="outline" className="gap-1">
                      <Clock className="w-3 h-3" />
                      {test.duration_minutes} min
                    </Badge>
                  </div>

                  <div className="text-sm text-muted-foreground">
                    {test.question_ids.length} questions
                  </div>

                  <Button 
                    className="w-full" 
                    onClick={() => navigate(`/tests/${test.id}`)}
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Start Test
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
