import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Mail, ArrowLeft, CheckCircle, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import api from '@/services/api';

const EmailVerification = () => {
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);
  const [token, setToken] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  // Get email from location state (from signup/login redirect)
  const email = location.state?.email || '';
  const fromSignup = location.state?.fromSignup || false;

  const handleTokenChange = (value: string) => {
    setToken(value);
  };

  const handleVerification = async () => {
    const trimmed = token.trim();
    if (!trimmed) {
      toast({
        title: "Token required",
        description: "Please paste the full verification token from your email.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await api.auth.verifyEmail(trimmed);
      
      if (response.success) {
        setVerified(true);
        toast({
          title: "Email verified!",
          description: response.errorMessage || "Your email has been successfully verified.",
        });
        
        // Redirect to login after a brief delay
        setTimeout(() => {
          navigate('/login', { 
            state: { message: 'Email verified successfully! You can now log in.' }
          });
        }, 2000);
      } else {
        const errorDesc = response.errorMessage ?? (response.errors ? Object.values(response.errors).flat().join(', ') : "Invalid or expired verification token.");
        toast({
          title: "Verification failed",
          description: errorDesc,
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Verification error",
        description: error.message || "An error occurred during verification.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email) {
      toast({
        title: "Email required",
        description: "Please go back to registration to get a verification email.",
        variant: "destructive",
      });
      return;
    }

    setResending(true);
    try {
      const response = await api.auth.resendVerification(email);
      
      if (response.success) {
        toast({
          title: "Verification email sent",
          description: response.errorMessage || "A new verification email has been sent to your inbox.",
        });
      } else {
        const errorDesc = response.errorMessage ?? (response.errors ? Object.values(response.errors).flat().join(', ') : "Failed to resend verification email.");
        toast({
          title: "Resend failed",
          description: errorDesc,
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Resend error",
        description: error.message || "An error occurred while resending email.",
        variant: "destructive",
      });
    } finally {
      setResending(false);
    }
  };

  if (verified) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-16">
          <div className="max-w-md mx-auto text-center">
            <Card>
              <CardContent className="p-8">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold mb-4">Email Verified!</h2>
                <p className="text-muted-foreground mb-6">
                  Your email has been successfully verified. You will be redirected to login shortly.
                </p>
                <Button onClick={() => navigate('/login')} className="w-full">
                  Continue to Login
                </Button>
              </CardContent>
            </Card>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-16">
        <div className="max-w-md mx-auto">
          <Link to="/login" className="inline-flex items-center text-primary hover:text-primary/80 mb-8 transition-smooth">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Login
          </Link>

          <Card>
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="w-8 h-8 text-primary" />
              </div>
              <CardTitle className="text-2xl font-bold">Verify Your Email</CardTitle>
              <p className="text-muted-foreground">
                {email ? (
                  <>We've sent a verification email to <strong>{email}</strong>. If you received a token, paste it below.</>
                ) : (
                  <>Enter the verification token sent to your email</>
                )}
              </p>
            </CardHeader>
            
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <Label className="block">Verification Token</Label>
                <Input
                  type="text"
                  placeholder="Paste your verification token here"
                  value={token}
                  onChange={(e) => handleTokenChange(e.target.value)}
                  className="w-full"
                  autoComplete="off"
                />
              </div>

              <Button 
                onClick={handleVerification}
                className="w-full"
                variant="cta"
                disabled={loading || !token.trim()}
              >
                {loading ? "Verifying..." : "Verify Email"}
              </Button>

              <div className="text-center space-y-3">
                <p className="text-sm text-muted-foreground">
                  Didn't receive the email?
                </p>
                <Button 
                  onClick={handleResendVerification} 
                  variant="outline" 
                  disabled={resending || !email}
                  className="w-full"
                >
                  {resending ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Resending...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Resend Verification Email
                    </>
                  )}
                </Button>
              </div>

              {!email && (
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">
                    Need to register first?
                  </p>
                  <Link to="/signup" className="text-primary hover:text-primary/80 font-medium">
                    Sign up
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default EmailVerification;