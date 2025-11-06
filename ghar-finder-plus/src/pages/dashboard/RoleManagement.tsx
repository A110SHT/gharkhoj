import React, { useEffect, useState } from 'react';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PlusCircle, Trash2, Shield, Pencil, Check, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { usePermissions } from '@/contexts/PermissionContext';

const RoleManagement: React.FC = () => {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const { hasPermission } = usePermissions();
  const [allowedRoles, setAllowedRoles] = useState<string[]>([]);
  const [publicRoles, setPublicRoles] = useState<string[]>([]);
  const [newRole, setNewRole] = useState('');
  const [newRolePublic, setNewRolePublic] = useState(false);
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [loading, setLoading] = useState(true);
  const protectedRoles = ['Admin', 'SuperAdmin'];

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      const roles = await api.roles.getAllowed();
      const pubs = await api.roles.getPublic();
      setAllowedRoles(roles);
      setPublicRoles(pubs);
    } catch (error) {
      console.error('Error fetching roles:', error);
      toast({ title: 'Error', description: 'Failed to fetch roles', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleAddRole = async () => {
    const role = newRole.trim();
    if (!role) return;

    try {
      await api.roles.create(role, newRolePublic);
      setAllowedRoles(prev => Array.from(new Set([...prev, role])));
      if (newRolePublic) {
        setPublicRoles(prev => Array.from(new Set([...prev, role])));
      }
      toast({ title: 'Role added', description: `Added role: ${role}${newRolePublic ? ' (public)' : ''}` });
      setNewRole('');
      setNewRolePublic(false);
    } catch (error: any) {
      console.error('Error adding role:', error);
      toast({ title: 'Error', description: error?.message || 'Failed to add role', variant: 'destructive' });
    }
  };

  const handleRemoveRole = async (role: string) => {
    try {
      await api.roles.remove(role);
      setAllowedRoles(prev => prev.filter(r => r !== role));
      setPublicRoles(prev => prev.filter(r => r !== role));
      toast({ title: 'Role removed', description: `Removed role: ${role}` });
    } catch (error: any) {
      console.error('Error removing role:', error);
      toast({ title: 'Error', description: error?.message || 'Failed to remove role', variant: 'destructive' });
    }
  };

  const handleTogglePublic = async (role: string, isPublic: boolean) => {
    try {
      await api.roles.setPublic(role, isPublic);
      setPublicRoles(prev => {
        const set = new Set(prev);
        if (isPublic) set.add(role); else set.delete(role);
        return Array.from(set);
      });
      toast({ title: 'Updated', description: `${role} is now ${isPublic ? 'public' : 'private'}` });
    } catch (error: any) {
      console.error('Error updating role public flag:', error);
      toast({ title: 'Error', description: error?.message || 'Failed to update role visibility', variant: 'destructive' });
    }
  };

  const startEditRole = (role: string) => {
    if (protectedRoles.includes(role)) return;
    setEditingRole(role);
    setRenameInput(role);
  };

  const cancelEditRole = () => {
    setEditingRole(null);
    setRenameInput('');
  };

  const submitRenameRole = async () => {
    const oldName = editingRole;
    const newName = renameInput.trim();
    if (!oldName) return;
    if (!newName || newName === oldName) {
      toast({ title: 'No changes', description: 'Enter a different name to rename.' });
      return;
    }
    if (protectedRoles.includes(oldName)) {
      toast({ title: 'Protected', description: 'Protected roles cannot be renamed.', variant: 'destructive' });
      return;
    }
    try {
      setRenaming(true);
      await api.roles.rename(oldName, newName);
      setAllowedRoles(prev => prev.map(r => (r === oldName ? newName : r)));
      setPublicRoles(prev => prev.map(r => (r === oldName ? newName : r)));
      toast({ title: 'Role renamed', description: `${oldName} → ${newName}` });
      setEditingRole(null);
      setRenameInput('');
    } catch (error: any) {
      console.error('Error renaming role:', error);
      toast({ title: 'Error', description: error?.message || 'Failed to rename role', variant: 'destructive' });
    } finally {
      setRenaming(false);
    }
  };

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

  return (
    <div className="space-y-8">
      <PageHeader title="Role Management" description="Manage allowed roles available in the system" />

      {/* Add Role */}
      {hasPermission('dashboard:role-management:add') && (
        <Card>
          <CardHeader>
            <CardTitle>Add New Role</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter new role (e.g., Broker)"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                />
                <Button onClick={handleAddRole} disabled={!newRole.trim()}>
                  <PlusCircle className="h-4 w-4 mr-2" />
                  Add Role
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Switch id="newRolePublic" checked={newRolePublic} onCheckedChange={setNewRolePublic} />
                <Label htmlFor="newRolePublic">Publicly registerable</Label>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Role List */}
      <Card>
        <CardHeader>
          <CardTitle>Allowed Roles</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-muted-foreground">Loading roles...</div>
          ) : allowedRoles.length === 0 ? (
            <div className="text-muted-foreground">No roles found</div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Role</TableHead>
                    <TableHead>Public</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allowedRoles.map((role) => (
                    <TableRow key={role}>
                      <TableCell>
                        {editingRole === role ? (
                          <Input
                            placeholder="Enter new role name"
                            value={renameInput}
                            onChange={(e) => setRenameInput(e.target.value)}
                          />
                        ) : (
                          <Badge className="capitalize">{role}</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-start">
                          <Switch
                            checked={publicRoles.includes(role)}
                            onCheckedChange={(checked) => handleTogglePublic(role, !!checked)}
                            disabled={protectedRoles.includes(role)}
                          />
                        </div>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        {editingRole === role ? (
                          <>
                            <Button
                              size="sm"
                              onClick={submitRenameRole}
                              disabled={renaming || !renameInput.trim() || renameInput.trim() === role}
                              title="Save rename"
                            >
                              <Check className="h-4 w-4 mr-2" />
                              Save
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={cancelEditRole}
                              title="Cancel"
                            >
                              <X className="h-4 w-4 mr-2" />
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <>
                            {hasPermission('dashboard:role-management:edit') && (
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={protectedRoles.includes(role)}
                                onClick={() => startEditRole(role)}
                                title={protectedRoles.includes(role) ? 'Protected role cannot be edited' : `Edit ${role}`}
                              >
                                <Pencil className="h-4 w-4 mr-2" />
                                Edit
                              </Button>
                            )}
                            {hasPermission('dashboard:role-management:delete') && (
                              <Button
                                variant="destructive"
                                size="sm"
                                disabled={protectedRoles.includes(role)}
                                onClick={() => handleRemoveRole(role)}
                                title={protectedRoles.includes(role) ? 'Protected role cannot be removed' : `Remove ${role}`}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Remove
                              </Button>
                            )}
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default RoleManagement;