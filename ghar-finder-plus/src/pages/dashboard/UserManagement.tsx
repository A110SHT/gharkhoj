import React, { useState, useEffect } from 'react';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Users, UserPlus, Search, Edit, Trash2, Shield, UserCheck, UserX, Mail, Calendar, KeyRound } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/contexts/PermissionContext';
import { api, User } from '@/services/api';

interface UserWithRoles extends User {
  roles: string[];
}

const UserManagement = () => {
  const { toast } = useToast();
  const { userRole, isAdmin } = useAuth();
  const { hasPermission } = usePermissions();
  const [users, setUsers] = useState<UserWithRoles[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [isAssignRoleDialogOpen, setIsAssignRoleDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserWithRoles | null>(null);
  const [manageRolesSelection, setManageRolesSelection] = useState<string[]>([]);
  const [allowedRoles, setAllowedRoles] = useState<string[]>([]);

  // Add user dialog state
  const [isAddUserDialogOpen, setIsAddUserDialogOpen] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserFullName, setNewUserFullName] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserRole, setNewUserRole] = useState('');
  const [newUserIsVerified, setNewUserIsVerified] = useState(false);

  // Set password dialog state
  const [isSetPasswordDialogOpen, setIsSetPasswordDialogOpen] = useState(false);
  const [setPasswordNew, setSetPasswordNew] = useState('');
  const [setPasswordConfirm, setSetPasswordConfirm] = useState('');
  const [settingPassword, setSettingPassword] = useState(false);

  const [isEditUserDialogOpen, setIsEditUserDialogOpen] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editUserIsVerified, setEditUserIsVerified] = useState<boolean | null>(null);
  const [updatingRoles, setUpdatingRoles] = useState(false);
  // Redirect non-admin users
  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Shield className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-muted-foreground">Access Denied</h2>
          <p className="text-muted-foreground">You don't have permission to access this page.</p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    fetchUsers();
    fetchAllowedRoles();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await api.users.getAll(1, 100);
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: "Error",
        description: "Failed to fetch users",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchAllowedRoles = async () => {
    try {
      const roles = await api.roles.getAllowed();
      setAllowedRoles(roles);
    } catch (error) {
      console.error('Error fetching allowed roles:', error);
    }
  };

  const handleAssignRole = async () => {
    if (!selectedUser) return;

    const existing = selectedUser.roles.map(r => r.trim().toLowerCase());
    const selected = manageRolesSelection.map(r => r.trim().toLowerCase());

    // SuperAdmin cannot be removed
    if (existing.includes('superadmin') && !selected.includes('superadmin')) {
      toast({
        title: 'Not allowed',
        description: 'SuperAdmin role cannot be removed',
        variant: 'destructive',
      });
      return;
    }

    try {
      setUpdatingRoles(true);
      const updated = await api.users.updateRoles(selectedUser.id, manageRolesSelection);
      setUsers(prev => prev.map(u =>
        u.id === selectedUser.id ? { ...u, roles: updated.roles || [...manageRolesSelection] } : u
      ));

      toast({
        title: 'Roles updated',
        description: `${selectedUser.fullName || selectedUser.email} roles saved`,
      });

      setIsAssignRoleDialogOpen(false);
      setSelectedUser(null);
      setManageRolesSelection([]);
    } catch (error: any) {
      console.error('Error updating roles:', error);
      const message = error?.message || 'Failed to update roles';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    } finally {
      setUpdatingRoles(false);
    }
  };

  const handleRemoveRole = async (user: UserWithRoles, roleToRemove: string) => {
    // Prevent removing SuperAdmin from UI to match backend restriction
    if (roleToRemove.toLowerCase() === 'superadmin') {
      toast({
        title: 'Not allowed',
        description: 'SuperAdmin role cannot be removed',
        variant: 'destructive',
      });
      return;
    }

    try {
      await api.users.removeRole(user.id, roleToRemove);
      setUsers(prev => prev.map(u =>
        u.id === user.id
          ? { ...u, roles: u.roles.filter(r => r.toLowerCase() !== roleToRemove.toLowerCase()) }
          : u
      ));

      toast({
        title: "Success",
        description: `Role ${roleToRemove} removed from ${user.fullName}`,
      });
    } catch (error) {
      console.error('Error removing role:', error);
      toast({
        title: "Error",
        description: "Failed to remove role",
        variant: "destructive",
      });
    }
  };

  const handleCreateUser = async () => {
    if (!newUserEmail.trim() || !newUserRole) return;
    try {
      const created = await api.users.create({
        email: newUserEmail.trim(),
        fullName: newUserFullName.trim() || undefined,
        phone: newUserPhone.trim() || undefined,
        roles: [newUserRole],
        isVerified: newUserIsVerified,
      });
      const createdWithRoles: UserWithRoles = { ...created, roles: (created as any).roles || [newUserRole] };
      setUsers(prev => [createdWithRoles, ...prev]);
      toast({ title: 'User created', description: `${created.fullName || created.email} added` });
      setIsAddUserDialogOpen(false);
      setNewUserEmail('');
      setNewUserFullName('');
      setNewUserPhone('');
      setNewUserRole('');
      setNewUserIsVerified(false);
    } catch (error: any) {
      console.error('Error creating user:', error);
      const message = error?.errors?.Roles?.[0] || error?.message || 'Failed to create user';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    }
  };

  const openEditUserDialog = (user: UserWithRoles) => {
    setSelectedUser(user);
    setEditFullName(user.fullName || '');
    setEditPhone(user.phone || '');
    setEditUserIsVerified(null);
    setIsEditUserDialogOpen(true);
  };

  const handleUpdateUser = async () => {
    if (!selectedUser) return;
    try {
      const payload: any = {
        fullName: editFullName,
        phone: editPhone,
      };
      if (editUserIsVerified !== null) {
        payload.isVerified = editUserIsVerified;
      }
      const updated = await api.users.update(selectedUser.id, payload);
      setUsers(prev => prev.map(u =>
        u.id === selectedUser.id
          ? { ...u, fullName: updated.fullName, phone: updated.phone }
          : u
      ));
      toast({ title: 'User updated', description: `${updated.fullName || updated.email} saved` });
      setIsEditUserDialogOpen(false);
      setSelectedUser(null);
      setEditUserIsVerified(null);
    } catch (error: any) {
      const message = error?.message || 'Failed to update user';
      console.error('Error updating user:', error);
      toast({ title: 'Error', description: message, variant: 'destructive' });
    }
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role.toLowerCase()) {
      case 'admin':
        return 'destructive';
      case 'superadmin':
        return 'destructive';
      case 'landlord':
        return 'default';
      case 'tenant':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  // Admin: set password handler
  const openSetPasswordDialog = (user: UserWithRoles) => {
    setSelectedUser(user);
    setSetPasswordNew('');
    setSetPasswordConfirm('');
    setIsSetPasswordDialogOpen(true);
  };

  const handleSetPassword = async () => {
    if (!selectedUser) return;
    if (!setPasswordNew || setPasswordNew.length < 6) {
      toast({ title: 'Invalid password', description: 'New password must be at least 6 characters', variant: 'destructive' });
      return;
    }
    if (setPasswordNew !== setPasswordConfirm) {
      toast({ title: 'Mismatch', description: 'Passwords do not match', variant: 'destructive' });
      return;
    }

    try {
      setSettingPassword(true);
      // Admin can change other users' passwords; currentPassword is ignored by backend but required by DTO
      await api.users.changePassword(selectedUser.id, {
        currentPassword: 'admin_override',
        newPassword: setPasswordNew,
        confirmNewPassword: setPasswordConfirm,
      });
      toast({ title: 'Password set', description: `${selectedUser.fullName || selectedUser.email} can now sign in.` });
      setIsSetPasswordDialogOpen(false);
      setSelectedUser(null);
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to set password', variant: 'destructive' });
    } finally {
      setSettingPassword(false);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.phone ? user.phone.toLowerCase().includes(searchTerm.toLowerCase()) : false);
    const matchesRole = roleFilter === 'all' || user.roles.some(role => role.toLowerCase() === roleFilter.toLowerCase());
    return matchesSearch && matchesRole;
  });

  const totalUsers = users.length;
  const adminUsers = users.filter(u => u.roles.includes('Admin')).length;
  const landlordUsers = users.filter(u => u.roles.includes('Landlord')).length;
  const tenantUsers = users.filter(u => u.roles.includes('Tenant')).length;
  const dynamicRoleOptions = Array.from(new Set([...allowedRoles, ...users.flatMap(u => u.roles)]));

  return (
    <div className="space-y-8">
        <PageHeader
          title="User Management"
          description="Manage system users and their roles"
          action={
            hasPermission('user.add') && (
              <Button onClick={() => setIsAddUserDialogOpen(true)}>
                <UserPlus className="mr-2 h-4 w-4" />
                Add User
              </Button>
            )
          }
        />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalUsers}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Admins</CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{adminUsers}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Landlords</CardTitle>
              <UserCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{landlordUsers}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tenants</CardTitle>
              <UserX className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{tenantUsers}</div>
            </CardContent>
          </Card>
        </div>

        {/* Role List removed per request */}

        {/* Filters and Search */}
        <Card>
          <CardHeader>
            <CardTitle>Users</CardTitle>
          </CardHeader>
          <CardContent>

            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search users..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  {dynamicRoleOptions.map((role) => (
                    <SelectItem key={role} value={role.toLowerCase()}>{role}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Users Table */}
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Verified</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Roles</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        Loading users...
                      </TableCell>
                    </TableRow>
                  ) : filteredUsers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        No users found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{user.fullName}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            <Mail className="h-4 w-4 mr-2 text-muted-foreground" />
                            {user.email}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center text-sm">
                            {user.isVerified ? (
                              <>
                                <UserCheck className="h-4 w-4 mr-2 text-green-600" />
                                Verified
                              </>
                            ) : (
                              <>
                                <UserX className="h-4 w-4 mr-2 text-muted-foreground" />
                                Unverified
                              </>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {user.phone ? user.phone : '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {user.roles.map((role) => (
                              <Badge
                                key={role}
                                variant={getRoleBadgeVariant(role)}
                              >
                                {role}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center text-sm text-muted-foreground">
                            <Calendar className="h-4 w-4 mr-2" />
                            {new Date(user.createdAt).toLocaleDateString()}
                          </div>
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          {hasPermission('dashboard:user-management:edit') && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                openEditUserDialog(user);
                              }}
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </Button>
                          )}
                          {hasPermission('dashboard:user-management:manage-roles') && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedUser(user);
                                setManageRolesSelection([...user.roles]);
                                setIsAssignRoleDialogOpen(true);
                              }}
                            >
                              <UserPlus className="h-4 w-4 mr-2" />
                              Manage Roles
                            </Button>
                          )}
                          {hasPermission('dashboard:user-management:set-password') && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openSetPasswordDialog(user)}
                            >
                              <KeyRound className="h-4 w-4 mr-2" />
                              Set Password
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Manage Roles Dialog */}
        <Dialog open={isAssignRoleDialogOpen} onOpenChange={setIsAssignRoleDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Manage Roles for {selectedUser?.fullName || selectedUser?.email}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Roles</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {dynamicRoleOptions.map((role) => {
                    const roleLower = role.toLowerCase();
                    const hasSuperAdmin = selectedUser?.roles.some(r => r.toLowerCase() === 'superadmin');
                    const disabled = roleLower === 'superadmin' && hasSuperAdmin;
                    const checked = manageRolesSelection.some(r => r.toLowerCase() === roleLower);
                    return (
                      <label key={role} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={disabled || updatingRoles}
                          onChange={(e) => {
                            const isChecked = e.target.checked;
                            setManageRolesSelection(prev => {
                              const setLower = new Set(prev.map(r => r.toLowerCase()));
                              if (isChecked) {
                                if (!setLower.has(roleLower)) return [...prev, role];
                                return prev;
                              } else {
                                if (disabled) return prev;
                                return prev.filter(r => r.toLowerCase() !== roleLower);
                              }
                            });
                          }}
                        />
                        <span>{role}{disabled ? ' (locked)' : ''}</span>
                      </label>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Check to add; uncheck to remove.</p>
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsAssignRoleDialogOpen(false);
                    setSelectedUser(null);
                    setManageRolesSelection([]);
                  }}
                  disabled={updatingRoles}
                >
                  Cancel
                </Button>
                <Button onClick={handleAssignRole} disabled={updatingRoles || !selectedUser}>
                  {updatingRoles ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        {/* Set Password Dialog */}
        <Dialog open={isSetPasswordDialogOpen} onOpenChange={setIsSetPasswordDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Set Password for {selectedUser?.fullName || selectedUser?.email}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="new-password">New Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={setPasswordNew}
                  onChange={(e) => setSetPasswordNew(e.target.value)}
                  placeholder="Enter new password"
                />
              </div>
              <div>
                <Label htmlFor="confirm-password">Confirm New Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={setPasswordConfirm}
                  onChange={(e) => setSetPasswordConfirm(e.target.value)}
                  placeholder="Confirm new password"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsSetPasswordDialogOpen(false);
                    setSelectedUser(null);
                    setSetPasswordNew('');
                    setSetPasswordConfirm('');
                  }}
                >
                  Cancel
                </Button>
                <Button onClick={handleSetPassword} disabled={settingPassword || !setPasswordNew || setPasswordNew.length < 6 || setPasswordNew !== setPasswordConfirm}>
                  {settingPassword ? 'Setting...' : 'Set Password'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        {/* Add User Dialog */}
        <Dialog open={isAddUserDialogOpen} onOpenChange={setIsAddUserDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add User</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="user@example.com"
                />
              </div>
              <div>
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  value={newUserFullName}
                  onChange={(e) => setNewUserFullName(e.target.value)}
                  placeholder="Full name"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={newUserPhone}
                  onChange={(e) => setNewUserPhone(e.target.value)}
                  placeholder="+977-98XXXXXXX"
                />
              </div>
              <div>
                <Label htmlFor="newUserRole">Role</Label>
                <Select value={newUserRole} onValueChange={setNewUserRole}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a role" />
                  </SelectTrigger>
                  <SelectContent>
                    {allowedRoles.map((role) => (
                      <SelectItem key={role} value={role}>{role}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  id="isVerified"
                  type="checkbox"
                  checked={newUserIsVerified}
                  onChange={(e) => setNewUserIsVerified(e.target.checked)}
                />
                <Label htmlFor="isVerified">Is Verified (email)</Label>
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsAddUserDialogOpen(false);
                    setNewUserEmail('');
                    setNewUserFullName('');
                    setNewUserPhone('');
                    setNewUserRole('');
                    setNewUserIsVerified(false);
                  }}
                >
                  Cancel
                </Button>
                <Button onClick={handleCreateUser} disabled={!newUserEmail.trim() || !newUserRole}>
                  Create User
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit User Dialog */}
        <Dialog open={isEditUserDialogOpen} onOpenChange={setIsEditUserDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit User</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="editFullName">Full Name</Label>
                <Input id="editFullName" value={editFullName} onChange={(e) => setEditFullName(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="editPhone">Phone</Label>
                <Input id="editPhone" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
              </div>
              <div className="flex items-center space-x-2">
                <input
                  id="editIsVerified"
                  type="checkbox"
                  checked={!!editUserIsVerified}
                  onChange={(e) => setEditUserIsVerified(e.target.checked)}
                />
                <Label htmlFor="editIsVerified">Is Verified (email)</Label>
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsEditUserDialogOpen(false);
                    setSelectedUser(null);
                    setEditUserIsVerified(null);
                  }}
                >
                  Cancel
                </Button>
                <Button onClick={handleUpdateUser} disabled={!selectedUser}>
                  Save Changes
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
  );
};

export default UserManagement;