import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { getStudyMaterials, createStudyMaterial, deleteStudyMaterial } from '@/db/api';
import { supabase } from '@/db/supabase';
import type { StudyMaterial } from '@/types';
import { Upload, FileText, Trash2, Loader2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function StudyMaterialsPage() {
  const { user } = useAuth();
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [chapter, setChapter] = useState('');
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (user) {
      loadMaterials();
    }
  }, [user]);

  const loadMaterials = async () => {
    try {
      const data = await getStudyMaterials(user!.id);
      setMaterials(data);
    } catch (error) {
      console.error('Failed to load materials:', error);
      toast.error('Failed to load study materials');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title) {
      toast.error('Please provide title and file');
      return;
    }

    setUploading(true);

    try {
      // Upload file to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${user!.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('app-978gse9qsmpt_study_materials')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('app-978gse9qsmpt_study_materials')
        .getPublicUrl(fileName);

      // Create material record
      const material = await createStudyMaterial({
        user_id: user!.id,
        title,
        file_url: publicUrl,
        file_type: file.type,
        subject: subject || undefined,
        chapter: chapter || undefined,
        processed: false,
      });

      // Process PDF with AI
      if (file.type === 'application/pdf') {
        toast.info('Processing PDF with AI... This may take a minute.');
        
        const { data: { session } } = await supabase.auth.getSession();
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
        
        fetch(`${supabaseUrl}/functions/v1/process_pdf`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({
            materialId: material.id,
            fileUrl: publicUrl,
          }),
        }).then(async (res) => {
          if (res.ok) {
            const result = await res.json();
            toast.success(`Generated ${result.questionsGenerated} questions!`);
            loadMaterials();
          }
        }).catch((err) => {
          console.error('PDF processing error:', err);
        });
      }

      setMaterials([material, ...materials]);
      setTitle('');
      setSubject('');
      setChapter('');
      setFile(null);
      toast.success('Material uploaded successfully!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload material');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (materialId: string) => {
    try {
      await deleteStudyMaterial(materialId);
      setMaterials(materials.filter(m => m.id !== materialId));
      toast.success('Material deleted');
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete material');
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
        <h1 className="text-3xl font-bold">Study Materials</h1>
        <p className="text-muted-foreground mt-1">
          Upload your notes and PDFs. AI will generate questions automatically.
        </p>
      </div>

      {/* Upload Form */}
      <Card>
        <CardHeader>
          <CardTitle>Upload New Material</CardTitle>
          <CardDescription>
            Upload PDF files or images. AI will extract text and generate questions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Chapter 5 Notes"
                  required
                  disabled={uploading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., Mathematics"
                  disabled={uploading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="chapter">Chapter</Label>
                <Input
                  id="chapter"
                  value={chapter}
                  onChange={(e) => setChapter(e.target.value)}
                  placeholder="e.g., Calculus"
                  disabled={uploading}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="file">File *</Label>
              <Input
                id="file"
                type="file"
                accept=".pdf,image/*"
                onChange={handleFileChange}
                required
                disabled={uploading}
              />
              <p className="text-xs text-muted-foreground">
                Supported formats: PDF, JPG, PNG (Max 10MB)
              </p>
            </div>
            <Button type="submit" disabled={uploading}>
              {uploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Material
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Materials Grid */}
      {materials.length === 0 ? (
        <Alert>
          <AlertDescription>
            No study materials yet. Upload your first material to get started!
          </AlertDescription>
        </Alert>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {materials.map((material) => (
            <Card key={material.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg truncate">{material.title}</CardTitle>
                    <CardDescription className="mt-1">
                      {material.subject && <span>{material.subject}</span>}
                      {material.chapter && <span> • {material.chapter}</span>}
                    </CardDescription>
                  </div>
                  <FileText className="w-5 h-5 text-muted-foreground shrink-0 ml-2" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    {material.processed ? (
                      <Badge variant="default" className="gap-1">
                        <CheckCircle className="w-3 h-3" />
                        Processed
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Processing...</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Uploaded {new Date(material.created_at).toLocaleDateString()}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => window.open(material.file_url, '_blank')}
                    >
                      View
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(material.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
