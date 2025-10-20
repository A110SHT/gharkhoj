import React, { useMemo, useState } from 'react';
import { useSearchParams, Link as RouterLink } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle, XCircle, Link as LinkIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';

const TenantLinkVerify: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = useMemo(() => searchParams.get('token') || '', [searchParams]);
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<{ status: 'idle' | 'success' | 'rejected' | 'error'; requiresRegistration?: boolean; message?: string; warnings?: string[] }>({ status: 'idle' });

  const handleVerify = async (accept: boolean) => {
    if (!token) {
      toast({ title: 'Invalid Link', description: 'Missing invite token', variant: 'destructive' });
      setResult({ status: 'error', message: 'Invite token is missing' });
      return;
    }
    setVerifying(true);
    try {
      const res = await api.tenantLinks.verify({ token, accept });
      if (accept) {
        if (res.requiresRegistration) {
          setResult({ status: 'success', requiresRegistration: true, message: 'Account required to accept invite. Please sign up or log in to continue.' });
          toast({ title: 'Action Required', description: 'Please sign up or log in to continue.' });
        } else if (res.success) {
          setResult({ status: 'success', message: 'Invite accepted successfully. Your tenancy has been recorded.', warnings: res.warnings || [] });
          toast({ title: 'Invite Accepted', description: 'Your tenancy is now recorded and will appear in the landlord’s dashboard.' });
          if (Array.isArray(res.warnings) && res.warnings.length > 0) {
            res.warnings.forEach((w) => {
              toast({ title: 'Notice', description: w });
            });
          }
        } else {
          setResult({ status: 'error', message: 'Unable to accept invitation.' });
          toast({ title: 'Verification Failed', description: 'Unable to accept invitation.', variant: 'destructive' });
        }
      } else {
        setResult({ status: 'rejected', message: 'Invite rejected.' });
        toast({ title: 'Invite Rejected', description: 'You have rejected the invitation.' });
      }
    } catch (error: any) {
      const rawMsg = typeof error?.message === 'string' ? error.message : '';
      let message = rawMsg || 'Verification failed.';
      const lower = rawMsg.toLowerCase();
      if (lower.includes('unauthorized')) {
        message = 'You must log in with the invited account to accept this invite.';
      } else if (lower.includes('invalid token')) {
        message = 'This link is invalid or has expired.';
      } else if (lower.includes('unable to accept invitation')) {
        message = 'Unable to accept invite. Ensure you’re signed in with the invited email/phone and that the invite hasn’t expired or been used.';
      }
      setResult({ status: 'error', message });
      toast({ title: 'Verification Failed', description: message, variant: 'destructive' });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <Card className="max-w-2xl mx-auto bg-gradient-card shadow-elegant border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LinkIcon className="h-5 w-5 text-primary" />
              Tenant Invitation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Invite Token</Label>
              <Input value={token} readOnly />
            </div>
            {result.status === 'idle' && (
              <div className="space-y-3">
                {!isAuthenticated ? (
                  <>
                    <p className="text-sm text-muted-foreground">Log in or sign up to accept this invite.</p>
                    <div className="flex gap-3">
                      <RouterLink to={`/login?redirect=${encodeURIComponent(`/tenant-link/verify?token=${token}`)}`}>
                        <Button className="gap-2">
                          <CheckCircle className="h-4 w-4" />
                          Log in to Accept
                        </Button>
                      </RouterLink>
                      <Button variant="outline" onClick={() => handleVerify(false)} disabled={verifying} className="gap-2">
                        <XCircle className="h-4 w-4" />
                        Reject Invite
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="flex gap-3">
                    <Button onClick={() => handleVerify(true)} disabled={verifying} className="gap-2">
                      {verifying ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Verifying...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-4 w-4" />
                          Accept Invite
                        </>
                      )}
                    </Button>
                    <Button variant="outline" onClick={() => handleVerify(false)} disabled={verifying} className="gap-2">
                      <XCircle className="h-4 w-4" />
                      Reject Invite
                    </Button>
                  </div>
                )}
              </div>
            )}
            {result.status === 'success' && (
              <div className="space-y-2">
                <p className="text-green-600 font-medium">{result.message}</p>
                {result.requiresRegistration ? (
                  <p className="text-sm">You need an account to proceed. <RouterLink to="/signup" className="text-primary underline">Sign up</RouterLink> or <RouterLink to="/login" className="text-primary underline">log in</RouterLink>.</p>
                ) : (
                  <p className="text-sm">You may now <RouterLink to="/dashboard" className="text-primary underline">go to your dashboard</RouterLink>.</p>
                )}
                {Array.isArray(result.warnings) && result.warnings.length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm text-muted-foreground">Notes:</p>
                    <ul className="list-disc pl-6 text-sm">
                      {result.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {result.status === 'rejected' && (
              <p className="text-muted-foreground">{result.message}</p>
            )}
            {result.status === 'error' && (
              <p className="text-destructive">{result.message}</p>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default TenantLinkVerify;