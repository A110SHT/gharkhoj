import React from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import RoleGuard from '@/components/RoleGuard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileText, Clock, CheckCircle, XCircle, Eye } from 'lucide-react';

const MyApplications = () => {
  const applications = [
    {
      id: 1,
      propertyTitle: "Luxury Apartment in Downtown",
      propertyLocation: "Mumbai, Maharashtra",
      status: "pending",
      applicationDate: "2024-01-20",
      responseDate: null,
      message: "Application submitted and under review"
    },
    {
      id: 2,
      propertyTitle: "Modern Villa with Garden",
      propertyLocation: "Pune, Maharashtra",
      status: "approved",
      applicationDate: "2024-01-15",
      responseDate: "2024-01-18",
      message: "Congratulations! Your application has been approved"
    },
    {
      id: 3,
      propertyTitle: "Cozy Studio Near IT Park",
      propertyLocation: "Bangalore, Karnataka",
      status: "rejected",
      applicationDate: "2024-01-10",
      responseDate: "2024-01-12",
      message: "Application was not successful this time"
    }
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'approved':
        return <CheckCircle className="h-4 w-4" />;
      case 'rejected':
        return <XCircle className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'pending':
        return 'secondary';
      case 'approved':
        return 'default';
      case 'rejected':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  return (
    <DashboardLayout>
      <RoleGuard allowedRoles={['Tenant']}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">My Applications</h1>
            <p className="text-muted-foreground">Track your property applications</p>
          </div>
          <Badge variant="secondary">{applications.length} Applications</Badge>
        </div>

        {applications.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No applications yet</h3>
              <p className="text-muted-foreground mb-4">Start applying to properties you're interested in</p>
              <Button>Browse Properties</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {applications.map((application) => (
              <Card key={application.id}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="text-lg font-semibold">{application.propertyTitle}</h3>
                        <Badge 
                          variant={getStatusVariant(application.status)}
                          className="flex items-center gap-1"
                        >
                          {getStatusIcon(application.status)}
                          {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
                        </Badge>
                      </div>
                      
                      <p className="text-muted-foreground">{application.propertyLocation}</p>
                      
                      <div className="text-sm text-muted-foreground space-y-1">
                        <p>Applied: {new Date(application.applicationDate).toLocaleDateString()}</p>
                        {application.responseDate && (
                          <p>Response: {new Date(application.responseDate).toLocaleDateString()}</p>
                        )}
                      </div>
                      
                      <p className="text-sm">{application.message}</p>
                    </div>
                    
                    <div className="flex gap-2 ml-4">
                      <Button size="sm" variant="outline">
                        <Eye className="mr-2 h-4 w-4" />
                        View Property
                      </Button>
                      {application.status === 'approved' && (
                        <Button size="sm">Contact Owner</Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      </RoleGuard>
    </DashboardLayout>
  );
};

export default MyApplications;