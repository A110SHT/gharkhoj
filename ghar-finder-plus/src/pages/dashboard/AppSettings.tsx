import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  Settings as SettingsIcon, 
  Mail, 
  MessageSquare, 
  Shield, 
  TestTube,
  CheckCircle,
  XCircle,
  Loader2
} from 'lucide-react';
import { API_BASE_URL } from '@/services/api';

interface EmailSettings {
  smtpHost: string;
  smtpPort: number;
  enableSsl: boolean;
  fromAddress: string;
  fromName: string;
  isConfigured: boolean;
}

interface SmsSettings {
  provider: string;
  apiUrl: string;
  from: string;
  enabled: boolean;
  isConfigured: boolean;
}

interface VerificationSettings {
  emailVerificationEnabled: boolean;
  phoneVerificationEnabled: boolean;
  emailTokenExpiryMinutes: number;
  phoneCodeExpiryMinutes: number;
  maxVerificationAttempts: number;
}

const AppSettings = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [testingSms, setTestingSms] = useState(false);
  
  const [emailSettings, setEmailSettings] = useState<EmailSettings>({
    smtpHost: '',
    smtpPort: 587,
    enableSsl: true,
    fromAddress: '',
    fromName: '',
    isConfigured: false
  });

  const [smsSettings, setSmsSettings] = useState<SmsSettings>({
    provider: '',
    apiUrl: '',
    from: '',
    enabled: true,
    isConfigured: false
  });

  const [verificationSettings, setVerificationSettings] = useState<VerificationSettings>({
    emailVerificationEnabled: true,
    phoneVerificationEnabled: true,
    emailTokenExpiryMinutes: 60,
    phoneCodeExpiryMinutes: 10,
    maxVerificationAttempts: 3
  });

  const [testEmail, setTestEmail] = useState('');
  const [testPhone, setTestPhone] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      // Load email settings
      const emailResponse = await fetch(`${API_BASE_URL}/settings/email`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      if (emailResponse.ok) {
        const emailData = await emailResponse.json();
        setEmailSettings(emailData);
      }

      // Load SMS settings
      const smsResponse = await fetch(`${API_BASE_URL}/settings/sms`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      if (smsResponse.ok) {
        const smsData = await smsResponse.json();
        setSmsSettings(smsData);
      }

      // Load verification settings
      const verificationResponse = await fetch(`${API_BASE_URL}/settings/verification`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      if (verificationResponse.ok) {
        const verificationData = await verificationResponse.json();
        setVerificationSettings(verificationData);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load settings",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const testEmailConfiguration = async () => {
    if (!testEmail) {
      toast({
        title: "Error",
        description: "Please enter an email address to test",
        variant: "destructive"
      });
      return;
    }

    setTestingEmail(true);
    try {
      const response = await fetch(`${API_BASE_URL}/settings/test-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({ email: testEmail })
      });

      const result = await response.json();
      
      if (response.ok) {
        toast({
          title: "Success",
          description: "Test email sent successfully!",
        });
      } else {
        toast({
          title: "Error",
          description: result.message || "Failed to send test email",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send test email",
        variant: "destructive"
      });
    } finally {
      setTestingEmail(false);
    }
  };

  const testSmsConfiguration = async () => {
    if (!testPhone) {
      toast({
        title: "Error",
        description: "Please enter a phone number to test",
        variant: "destructive"
      });
      return;
    }

    setTestingSms(true);
    try {
      const response = await fetch(`${API_BASE_URL}/settings/test-sms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({ phoneNumber: testPhone })
      });

      const result = await response.json();
      
      if (response.ok) {
        toast({
          title: "Success",
          description: "Test SMS sent successfully!",
        });
      } else {
        toast({
          title: "Error",
          description: result.message || "Failed to send test SMS",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send test SMS",
        variant: "destructive"
      });
    } finally {
      setTestingSms(false);
    }
  };

  const handleVerificationToggle = (key: keyof VerificationSettings, value: boolean | number) => {
    setVerificationSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const saveVerificationSettings = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`${API_BASE_URL}/settings/verification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(verificationSettings)
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Verification settings saved successfully",
        });
      } else {
        throw new Error('Failed to save verification settings');
      }
    } catch (error) {
      console.error('Error saving verification settings:', error);
      toast({
        title: "Error",
        description: "Failed to save verification settings",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <RoleGuard allowedRoles={['Admin']}>
        <div className="space-y-6">
          <PageHeader 
            title="Application Settings"
            description="Configure email, SMS, and verification settings for your application"
            icon={<SettingsIcon className="h-6 w-6" />}
          />

          <Tabs defaultValue="email" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email Settings
              </TabsTrigger>
              <TabsTrigger value="sms" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                SMS Settings
              </TabsTrigger>
              <TabsTrigger value="verification" className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Verification
              </TabsTrigger>
            </TabsList>

            {/* Email Settings Tab */}
            <TabsContent value="email" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5" />
                    Email Configuration
                    <Badge variant={emailSettings.isConfigured ? "default" : "destructive"}>
                      {emailSettings.isConfigured ? (
                        <>
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Configured
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3 w-3 mr-1" />
                          Not Configured
                        </>
                      )}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="smtpHost">SMTP Host</Label>
                      <Input
                        id="smtpHost"
                        value={emailSettings.smtpHost}
                        readOnly
                        placeholder="smtp.gmail.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="smtpPort">SMTP Port</Label>
                      <Input
                        id="smtpPort"
                        type="number"
                        value={emailSettings.smtpPort}
                        readOnly
                        placeholder="465"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="fromAddress">From Address</Label>
                      <Input
                        id="fromAddress"
                        type="email"
                        value={emailSettings.fromAddress}
                        readOnly
                        placeholder="noreply@gharkhoj.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="fromName">From Name</Label>
                      <Input
                        id="fromName"
                        value={emailSettings.fromName}
                        readOnly
                        placeholder="GharKhoj"
                      />
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="enableSsl"
                      checked={emailSettings.enableSsl}
                      disabled
                    />
                    <Label htmlFor="enableSsl">Enable SSL/TLS</Label>
                  </div>

                  {/* Test Email */}
                  <div className="border-t pt-4">
                    <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                      <TestTube className="h-4 w-4" />
                      Test Email Configuration
                    </h4>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter email address to test"
                        value={testEmail}
                        onChange={(e) => setTestEmail(e.target.value)}
                        type="email"
                      />
                      <Button 
                        onClick={testEmailConfiguration}
                        disabled={testingEmail || !emailSettings.isConfigured}
                      >
                        {testingEmail ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <TestTube className="h-4 w-4 mr-2" />
                        )}
                        Send Test
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* SMS Settings Tab */}
            <TabsContent value="sms" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    SMS Configuration
                    <Badge variant={smsSettings.isConfigured ? "default" : "destructive"}>
                      {smsSettings.isConfigured ? (
                        <>
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Configured
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3 w-3 mr-1" />
                          Not Configured
                        </>
                      )}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="provider">Provider</Label>
                      <Input
                        id="provider"
                        value={smsSettings.provider}
                        readOnly
                        placeholder="Sparrow SMS"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="apiUrl">API URL</Label>
                      <Input
                        id="apiUrl"
                        value={smsSettings.apiUrl}
                        readOnly
                        placeholder="https://api.sparrowsms.com/v2"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="smsFrom">From Number/Name</Label>
                    <Input
                      id="smsFrom"
                      value={smsSettings.from}
                      readOnly
                      placeholder="GharKhoj"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="smsEnabled"
                      checked={smsSettings.enabled}
                      disabled
                    />
                    <Label htmlFor="smsEnabled">SMS Service Enabled</Label>
                  </div>

                  {/* Test SMS */}
                  <div className="border-t pt-4">
                    <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                      <TestTube className="h-4 w-4" />
                      Test SMS Configuration
                    </h4>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter phone number to test (e.g., +977-9841234567)"
                        value={testPhone}
                        onChange={(e) => setTestPhone(e.target.value)}
                        type="tel"
                      />
                      <Button 
                        onClick={testSmsConfiguration}
                        disabled={testingSms || !smsSettings.isConfigured}
                      >
                        {testingSms ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <TestTube className="h-4 w-4 mr-2" />
                        )}
                        Send Test
                      </Button>
                    </div>
                  </div>

                  {/* Documentation Link */}
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <h4 className="text-sm font-medium mb-2">SMS Provider Documentation</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      For detailed SMS configuration and API documentation, visit:
                    </p>
                    <a 
                      href="https://docs.sparrowsms.com/sms/documentation/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-primary hover:underline text-sm"
                    >
                      https://docs.sparrowsms.com/sms/documentation/
                    </a>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Verification Settings Tab */}
            <TabsContent value="verification" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    User Verification Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Email Verification */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-medium">Email Verification</h4>
                        <p className="text-sm text-muted-foreground">
                          Require users to verify their email address during registration
                        </p>
                      </div>
                      <Switch
                        checked={verificationSettings.emailVerificationEnabled}
                        onCheckedChange={(checked) => 
                          handleVerificationToggle('emailVerificationEnabled', checked)
                        }
                      />
                    </div>
                    
                    {verificationSettings.emailVerificationEnabled && (
                      <div className="ml-4 space-y-2">
                        <Label htmlFor="emailTokenExpiry">Email Token Expiry (minutes)</Label>
                        <Input
                          id="emailTokenExpiry"
                          type="number"
                          value={verificationSettings.emailTokenExpiryMinutes}
                          onChange={(e) => 
                            handleVerificationToggle('emailTokenExpiryMinutes', parseInt(e.target.value))
                          }
                          min="5"
                          max="1440"
                        />
                      </div>
                    )}
                  </div>

                  {/* Phone Verification */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-medium">Phone Number Verification</h4>
                        <p className="text-sm text-muted-foreground">
                          Require users to verify their phone number during registration
                        </p>
                      </div>
                      <Switch
                        checked={verificationSettings.phoneVerificationEnabled}
                        onCheckedChange={(checked) => 
                          handleVerificationToggle('phoneVerificationEnabled', checked)
                        }
                      />
                    </div>
                    
                    {verificationSettings.phoneVerificationEnabled && (
                      <div className="ml-4 space-y-2">
                        <Label htmlFor="phoneCodeExpiry">Phone Code Expiry (minutes)</Label>
                        <Input
                          id="phoneCodeExpiry"
                          type="number"
                          value={verificationSettings.phoneCodeExpiryMinutes}
                          onChange={(e) => 
                            handleVerificationToggle('phoneCodeExpiryMinutes', parseInt(e.target.value))
                          }
                          min="1"
                          max="60"
                        />
                      </div>
                    )}
                  </div>

                  {/* Max Attempts */}
                  <div className="space-y-2">
                    <Label htmlFor="maxAttempts">Maximum Verification Attempts</Label>
                    <Input
                      id="maxAttempts"
                      type="number"
                      value={verificationSettings.maxVerificationAttempts}
                      onChange={(e) => 
                        handleVerificationToggle('maxVerificationAttempts', parseInt(e.target.value))
                      }
                      min="1"
                      max="10"
                    />
                    <p className="text-sm text-muted-foreground">
                      Number of attempts allowed before blocking verification requests
                    </p>
                  </div>

                  {/* Save Button */}
                  <div className="flex justify-end pt-4 border-t">
                    <Button onClick={saveVerificationSettings}>
                      Save Verification Settings
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </RoleGuard>
    </DashboardLayout>
  );
};

export default AppSettings;