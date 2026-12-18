import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { getPaymentReceipts, createPaymentReceipt } from '@/db/api';
import { supabase } from '@/db/supabase';
import type { PaymentReceipt } from '@/types';
import { Upload, Loader2, CheckCircle, Clock, XCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function SubscriptionPage() {
  const { user, profile } = useAuth();
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [amount, setAmount] = useState('');
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (user) {
      loadReceipts();
    }
  }, [user]);

  const loadReceipts = async () => {
    try {
      const data = await getPaymentReceipts(user!.id);
      setReceipts(data);
    } catch (error) {
      console.error('Failed to load receipts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !amount) {
      toast.error('Please provide amount and receipt image');
      return;
    }

    setUploading(true);

    try {
      // Upload receipt image
      const fileExt = file.name.split('.').pop();
      const fileName = `${user!.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('app-978gse9qsmpt_payment_receipts')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('app-978gse9qsmpt_payment_receipts')
        .getPublicUrl(fileName);

      // Create receipt record
      const receipt = await createPaymentReceipt({
        user_id: user!.id,
        receipt_image_url: publicUrl,
        amount: parseFloat(amount),
        status: 'pending',
      });

      setReceipts([receipt, ...receipts]);
      setAmount('');
      setFile(null);
      
      // Show immediate verification message
      toast.loading('🔍 Verifying your payment receipt...', { id: 'verification' });

      // Call instant verification
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
        
        const verifyResponse = await fetch(`${supabaseUrl}/functions/v1/verify_payment_receipt`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({
            receiptImageUrl: publicUrl,
            claimedAmount: parseFloat(amount),
            receiptId: receipt.id,
          }),
        });

        const verifyResult = await verifyResponse.json();
        
        toast.dismiss('verification');

        if (verifyResult.success) {
          if (verifyResult.status === 'approved') {
            toast.success(verifyResult.message, { duration: 8000 });
            // Reload profile to show updated subscription
            setTimeout(() => window.location.reload(), 2000);
          } else {
            // Rejected
            toast.error(verifyResult.message, { duration: 10000 });
          }
        } else {
          toast.error(verifyResult.message || 'Verification failed', { duration: 5000 });
        }

        // Reload receipts to show updated status
        loadReceipts();
      } catch (verifyError) {
        console.error('Verification error:', verifyError);
        toast.dismiss('verification');
        toast.warning('Receipt uploaded but verification is pending. Admin will review shortly.', {
          duration: 5000,
        });
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to submit receipt');
    } finally {
      setUploading(false);
    }
  };

  const isActive = profile?.subscription_status === 'active';
  const endDate = profile?.subscription_end_date ? new Date(profile.subscription_end_date) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Subscription</h1>
        <p className="text-muted-foreground mt-1">
          Manage your premium subscription
        </p>
      </div>

      {/* Current Status */}
      <Card>
        <CardHeader>
          <CardTitle>Current Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="text-4xl">{isActive ? '⭐' : '🔓'}</div>
            <div>
              <p className="text-2xl font-bold">
                {isActive ? 'Premium Active' : 'Free Account'}
              </p>
              {isActive && endDate && (
                <p className="text-sm text-muted-foreground">
                  Valid until {endDate.toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pricing */}
      <Card>
        <CardHeader>
          <CardTitle>Premium Plans</CardTitle>
          <CardDescription>Choose a plan that works for you</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-6 rounded-lg border-2 border-border">
              <h3 className="text-xl font-bold mb-2">Basic</h3>
              <p className="text-3xl font-bold mb-4">₹99<span className="text-sm font-normal">/month</span></p>
              <ul className="space-y-2 text-sm">
                <li>✓ Unlimited AI Tutor</li>
                <li>✓ PDF Processing</li>
                <li>✓ Mock Tests</li>
                <li>✓ Progress Tracking</li>
              </ul>
            </div>
            <div className="p-6 rounded-lg border-2 border-primary bg-primary/5">
              <Badge className="mb-2">Popular</Badge>
              <h3 className="text-xl font-bold mb-2">Premium</h3>
              <p className="text-3xl font-bold mb-4">₹199<span className="text-sm font-normal">/month</span></p>
              <ul className="space-y-2 text-sm">
                <li>✓ Everything in Basic</li>
                <li>✓ Priority AI Processing</li>
                <li>✓ Advanced Analytics</li>
                <li>✓ Personalized Study Plans</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertDescription>
              <p className="font-medium mb-2">How to Subscribe:</p>
              <ol className="list-decimal list-inside space-y-1 text-sm">
                <li>Send payment of <strong>exactly ₹99 or ₹199</strong> to: <strong>7586089492</strong></li>
                <li>Take a clear screenshot of the payment success confirmation</li>
                <li>Upload the receipt below with the exact amount you paid</li>
                <li>⚡ <strong>Instant Verification:</strong> AI validates your receipt within 30 seconds!</li>
                <li>✅ If valid → Subscription activated immediately</li>
                <li>❌ If invalid → Clear reason provided, upload correct receipt</li>
              </ol>
            </AlertDescription>
          </Alert>

          <Alert className="bg-primary/10 border-primary">
            <AlertDescription>
              <p className="font-medium text-primary">⚡ Strict Verification Rules!</p>
              <p className="text-sm mt-1">
                Your receipt must show: (1) Amount exactly ₹99 or ₹199, (2) Payment to 7586089492, 
                (3) Transaction ID/UTR number, (4) Status: Success/Completed. All conditions must match for instant approval!
              </p>
            </AlertDescription>
          </Alert>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount Paid (₹)</Label>
              <Input
                id="amount"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="99 or 199"
                required
                disabled={uploading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="receipt">Payment Receipt</Label>
              <Input
                id="receipt"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                required
                disabled={uploading}
              />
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
                  Submit Receipt
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Receipt History */}
      {receipts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Receipt History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {receipts.map((receipt) => (
                <div key={receipt.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium">₹{receipt.amount}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(receipt.submitted_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {receipt.status === 'pending' && (
                      <Badge variant="secondary" className="gap-1">
                        <Clock className="w-3 h-3" />
                        Pending
                      </Badge>
                    )}
                    {receipt.status === 'approved' && (
                      <Badge variant="default" className="gap-1">
                        <CheckCircle className="w-3 h-3" />
                        Approved
                      </Badge>
                    )}
                    {receipt.status === 'rejected' && (
                      <Badge variant="destructive" className="gap-1">
                        <XCircle className="w-3 h-3" />
                        Rejected
                      </Badge>
                    )}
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
