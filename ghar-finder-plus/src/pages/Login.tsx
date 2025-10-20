import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Eye, EyeOff, Mail, Lock, ArrowLeft } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const { signIn, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  // Auto-redirect authenticated users if a redirect param is present
  useEffect(() => {
    const redirect = searchParams.get('redirect');
    if (isAuthenticated && redirect) {
      const target = redirect.startsWith('/') ? decodeURIComponent(redirect) : '/dashboard';
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, searchParams, navigate]);

  if (isAuthenticated && !searchParams.get('redirect')) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-16">
          <div className="max-w-md mx-auto">
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-2xl font-bold">You’re already signed in</CardTitle>
                <p className="text-muted-foreground">Continue to your dashboard</p>
              </CardHeader>
              <CardContent>
                <Button className="w-full" variant="cta" onClick={() => navigate('/dashboard')}>Go to Dashboard</Button>
              </CardContent>
            </Card>
          </div>
        </main>
        <Footer />
      </div>
    );
  }
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const { error } = await signIn(formData.email, formData.password);
      if (!error) {
        toast({
          title: "Welcome back!",
          description: "You have successfully signed in.",
        });
        const redirect = searchParams.get('redirect');
        const target = redirect && redirect.startsWith('/') ? decodeURIComponent(redirect) : '/dashboard';
        navigate(target);
      } else {
        const msg = typeof error === 'string' ? error : (error?.message || "Invalid email or password. Please try again.");
        const needsVerify = msg.toLowerCase().includes('verify') || msg.toLowerCase().includes('unverified') || msg.toLowerCase().includes('not verified');

        if (needsVerify) {
          toast({
            title: "Email verification required",
            description: msg,
          });
          navigate('/verify-email', { state: { email: formData.email } });
        } else {
          toast({
            title: "Login failed",
            description: msg,
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-16">
        <div className="max-w-md mx-auto">
          <Link to="/" className="inline-flex items-center text-primary hover:text-primary/80 mb-8 transition-smooth">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>

          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold">Welcome Back</CardTitle>
              <p className="text-muted-foreground">Sign in to your GharKhoj account</p>
            </CardHeader>
            
            <CardContent className="space-y-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="Enter your email"
                      value={formData.email}
                      onChange={handleChange}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={handleChange}
                      className="pl-10 pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <input type="checkbox" id="remember" className="rounded border-border" />
                    <Label htmlFor="remember" className="text-sm">Remember me</Label>
                  </div>
                  <Link to="/forgot-password" className="text-sm text-primary hover:text-primary/80">
                    Forgot password?
                  </Link>
                </div>

                <Button type="submit" className="w-full" variant="cta" disabled={loading}>
                  {loading ? "Signing In..." : "Sign In"}
                </Button>
              </form>

              <div className="relative">
                <Separator />
                <span className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-background px-2 text-sm text-muted-foreground">
                  or
                </span>
              </div>

              <div className="space-y-3">
                <Button variant="outline" className="w-full">
                  <img src="https://developers.google.com/identity/images/g-logo.png" alt="Google" className="w-4 h-4 mr-2" />
                  Continue with Google
                </Button>
                <Button variant="outline" className="w-full">
                  <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                  Continue with Facebook
                </Button>
              </div>

              <div className="text-center">
                <span className="text-muted-foreground">Don't have an account? </span>
                <Link to="/signup" className="text-primary hover:text-primary/80 font-medium">
                  Sign up
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Test Credentials Section */}
          <Card className="mt-6 border-dashed border-primary/30">
            <CardHeader>
              <CardTitle className="text-lg text-center">🧪 Test Credentials</CardTitle>
              <p className="text-sm text-muted-foreground text-center">Use these credentials to test different user roles</p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setFormData({ email: 'admin@test.com', password: 'admin123' })}
                  className="justify-start text-left"
                >
                  <span className="font-medium">Admin:</span> admin@test.com / admin123
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setFormData({ email: 'landlord@test.com', password: 'landlord123' })}
                  className="justify-start text-left"
                >
                  <span className="font-medium">Landlord:</span> landlord@test.com / landlord123
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setFormData({ email: 'tenant@test.com', password: 'tenant123' })}
                  className="justify-start text-left"
                >
                  <span className="font-medium">Tenant:</span> tenant@test.com / tenant123
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setFormData({ email: 'agent@test.com', password: 'agent123' })}
                  className="justify-start text-left"
                >
                  <span className="font-medium">Agent:</span> agent@test.com / agent123
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Login;