import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/AuthContext';
import { Settings as SettingsIcon, Bell, Shield, Eye, Trash2, Download } from 'lucide-react';
import api from '@/services/api';
import { useToast } from '@/hooks/use-toast';

const Settings = () => {
  const { user, userRole } = useAuth();
  const { toast } = useToast();
  const isTenant = (userRole?.toLowerCase() === 'tenant');
  const [notifications, setNotifications] = useState({
    email: true,
    sms: false,
    push: true,
    newProperties: true,
    priceUpdates: false,
    inquiries: true
  });

  const [privacy, setPrivacy] = useState({
    profileVisibility: 'public',
    showContact: true,
    showActivity: false
  });

  const [loadingSettings, setLoadingSettings] = useState(false);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadSettings = async () => {
      try {
        setLoadingSettings(true);
        const [notif, priv] = await Promise.all([
          api.settings.getUserNotifications(),
          api.settings.getUserPrivacy(),
        ]);
        if (!cancelled) {
          setNotifications({
            email: notif.email,
            sms: notif.sms,
            push: notif.push,
            newProperties: notif.newProperties,
            priceUpdates: notif.priceUpdates,
            inquiries: notif.inquiries,
          });
          setPrivacy({
            profileVisibility: priv.profileVisibility,
            showContact: priv.showContact,
            showActivity: priv.showActivity,
          });
        }
      } catch (err: any) {
        toast({
          title: 'Failed to load settings',
          description: err?.message || 'Could not fetch your preferences.',
          variant: 'destructive',
        });
      } finally {
        if (!cancelled) setLoadingSettings(false);
      }
    };
    loadSettings();
    return () => { cancelled = true; };
  }, [toast]);

  const handleChangePassword = async () => {
    if (!user?.id) {
      toast({ title: 'Error', description: 'User not loaded', variant: 'destructive' });
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      toast({ title: 'Invalid Password', description: 'New password must be at least 6 characters', variant: 'destructive' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast({ title: 'Mismatch', description: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    try {
      setChangingPassword(true);
      const payload = { currentPassword, newPassword, confirmNewPassword };
      const res = await api.users.changePassword(user.id, payload);
      toast({ title: 'Success', description: res?.message || 'Password updated successfully' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to update password', variant: 'destructive' });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleNotificationChange = async (key: string, value: boolean) => {
    const prev = notifications;
    const next = { ...notifications, [key]: value };
    setNotifications(next);
    try {
      setSavingNotifications(true);
      await api.settings.updateUserNotifications({
        email: next.email,
        sms: next.sms,
        push: next.push,
        newProperties: next.newProperties,
        priceUpdates: next.priceUpdates,
        inquiries: next.inquiries,
      });
      toast({ title: 'Notification settings saved' });
    } catch (err: any) {
      setNotifications(prev);
      toast({
        title: 'Failed to save notification setting',
        description: err?.message || 'Try again in a moment.',
        variant: 'destructive',
      });
    } finally {
      setSavingNotifications(false);
    }
  };

  const handlePrivacyChange = async (key: string, value: boolean | string) => {
    const prev = privacy;
    const next = { ...privacy, [key]: value } as typeof privacy;
    setPrivacy(next);
    try {
      setSavingPrivacy(true);
      await api.settings.updateUserPrivacy({
        profileVisibility: next.profileVisibility,
        showContact: next.showContact,
        showActivity: next.showActivity,
      });
      toast({ title: 'Privacy settings saved' });
    } catch (err: any) {
      setPrivacy(prev);
      toast({
        title: 'Failed to save privacy setting',
        description: err?.message || 'Try again in a moment.',
        variant: 'destructive',
      });
    } finally {
      setSavingPrivacy(false);
    }
  };

  return (
    <DashboardLayout>
      <RoleGuard allowedRoles={['Admin', 'Landlord', 'Tenant']}>
        <div className="space-y-6">
          <PageHeader 
            title="Settings"
            description="Manage your account preferences and settings"
          />

        {/* Notification Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notification Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">Receive notifications via email</p>
                </div>
                <Switch 
                  checked={notifications.email}
                  disabled={loadingSettings || savingNotifications}
                  onCheckedChange={(checked) => handleNotificationChange('email', checked)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">SMS Notifications</Label>
                  <p className="text-sm text-muted-foreground">Receive notifications via SMS</p>
                </div>
                <Switch 
                  checked={notifications.sms}
                  disabled={loadingSettings || savingNotifications}
                  onCheckedChange={(checked) => handleNotificationChange('sms', checked)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Push Notifications</Label>
                  <p className="text-sm text-muted-foreground">Receive push notifications in browser</p>
                </div>
                <Switch 
                  checked={notifications.push}
                  disabled={loadingSettings || savingNotifications}
                  onCheckedChange={(checked) => handleNotificationChange('push', checked)}
                />
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-medium">Content Notifications</h4>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">New Properties</Label>
                  <p className="text-sm text-muted-foreground">
                    {isTenant ? 'Get notified when new properties match your criteria' : 'Get notified about platform updates'}
                  </p>
                </div>
                <Switch 
                  checked={notifications.newProperties}
                  disabled={loadingSettings || savingNotifications}
                  onCheckedChange={(checked) => handleNotificationChange('newProperties', checked)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Price Updates</Label>
                  <p className="text-sm text-muted-foreground">
                    {isTenant ? 'Get notified when property prices change' : 'Get notified about market trends'}
                  </p>
                </div>
                <Switch 
                  checked={notifications.priceUpdates}
                  disabled={loadingSettings || savingNotifications}
                  onCheckedChange={(checked) => handleNotificationChange('priceUpdates', checked)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">
                    {isTenant ? 'Application Updates' : 'Inquiries'}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {isTenant ? 'Get notified about your application status' : 'Get notified about new inquiries'}
                  </p>
                </div>
                <Switch 
                  checked={notifications.inquiries}
                  disabled={loadingSettings || savingNotifications}
                  onCheckedChange={(checked) => handleNotificationChange('inquiries', checked)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Privacy Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Privacy Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Profile Visibility</Label>
                <Select 
                  value={privacy.profileVisibility} 
                  onValueChange={(value) => handlePrivacyChange('profileVisibility', value)}
                >
                  <SelectTrigger disabled={loadingSettings || savingPrivacy}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public">Public</SelectItem>
                    <SelectItem value="private">Private</SelectItem>
                    <SelectItem value="contacts">Contacts Only</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">Control who can see your profile</p>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Show Contact Information</Label>
                  <p className="text-sm text-muted-foreground">Allow others to see your contact details</p>
                </div>
                <Switch 
                  checked={privacy.showContact}
                  disabled={loadingSettings || savingPrivacy}
                  onCheckedChange={(checked) => handlePrivacyChange('showContact', checked)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Show Activity Status</Label>
                  <p className="text-sm text-muted-foreground">Let others see when you're online</p>
                </div>
                <Switch 
                  checked={privacy.showActivity}
                  disabled={loadingSettings || savingPrivacy}
                  onCheckedChange={(checked) => handlePrivacyChange('showActivity', checked)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Security Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Security Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="current-password">Current Password</Label>
              <Input id="current-password" type="password" placeholder="Enter current password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <Input id="new-password" type="password" placeholder="Enter new password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <Input id="confirm-password" type="password" placeholder="Confirm new password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} />
            </div>
            
            <Button onClick={handleChangePassword} disabled={changingPassword}>{changingPassword ? 'Updating...' : 'Update Password'}</Button>
          </CardContent>
        </Card>

        {/* Data Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Data Management
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium">Export Data</h4>
                <p className="text-sm text-muted-foreground">Download a copy of your data</p>
              </div>
              <Button variant="outline">
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium">Delete Account</h4>
                <p className="text-sm text-muted-foreground">Permanently delete your account and all data</p>
              </div>
              <Button variant="destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Account
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Save Changes */}
        <div className="flex justify-end">
          <Button 
            size="lg"
            disabled={savingNotifications || savingPrivacy}
            onClick={async () => {
              try {
                setSavingNotifications(true);
                setSavingPrivacy(true);
                await Promise.all([
                  api.settings.updateUserNotifications(notifications),
                  api.settings.updateUserPrivacy(privacy),
                ]);
                toast({ title: 'All settings saved' });
              } catch (err: any) {
                toast({ title: 'Failed to save settings', description: err?.message || 'Try again.', variant: 'destructive' });
              } finally {
                setSavingNotifications(false);
                setSavingPrivacy(false);
              }
            }}
          >
            Save All Changes
          </Button>
        </div>
      </div>
      </RoleGuard>
    </DashboardLayout>
  );
};

export default Settings;