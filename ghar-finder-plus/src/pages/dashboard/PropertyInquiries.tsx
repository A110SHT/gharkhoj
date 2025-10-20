import React from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import RoleGuard from '@/components/RoleGuard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MessageSquare, Phone, Mail, Eye, Star } from 'lucide-react';

const PropertyInquiries = () => {
  const inquiries = [
    {
      id: 1,
      propertyTitle: "Luxury Penthouse - Mumbai",
      inquirerName: "Rahul Sharma",
      inquirerEmail: "rahul.sharma@email.com",
      inquirerPhone: "+91 98765 43210",
      message: "I'm interested in viewing this property. When would be a good time to schedule a visit?",
      date: "2024-01-20",
      status: "new",
      rating: null,
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=rahul"
    },
    {
      id: 2,
      propertyTitle: "Modern Apartment - Delhi",
      inquirerName: "Priya Patel",
      inquirerEmail: "priya.patel@email.com",
      inquirerPhone: "+91 87654 32109",
      message: "Could you provide more details about the parking facility and maintenance charges?",
      date: "2024-01-19",
      status: "responded",
      rating: 5,
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=priya"
    },
    {
      id: 3,
      propertyTitle: "Villa in Goa",
      inquirerName: "Amit Kumar",
      inquirerEmail: "amit.kumar@email.com",
      inquirerPhone: "+91 76543 21098",
      message: "Is this property available for long-term rental? I'm looking for a 2-year lease.",
      date: "2024-01-18",
      status: "new",
      rating: null,
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=amit"
    }
  ];

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'new':
        return 'default';
      case 'responded':
        return 'secondary';
      case 'closed':
        return 'outline';
      default:
        return 'outline';
    }
  };

  return (
    <DashboardLayout>
      <RoleGuard allowedRoles={['Admin', 'Landlord']}>
        <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Property Inquiries</h1>
            <p className="text-muted-foreground">Manage inquiries from potential buyers and renters</p>
          </div>
          <Badge variant="secondary">{inquiries.filter(i => i.status === 'new').length} New</Badge>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Inquiries</p>
                  <p className="text-2xl font-bold">{inquiries.length}</p>
                </div>
                <MessageSquare className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">New Inquiries</p>
                  <p className="text-2xl font-bold">{inquiries.filter(i => i.status === 'new').length}</p>
                </div>
                <Badge className="h-8 w-8 rounded-full p-0 flex items-center justify-center">
                  {inquiries.filter(i => i.status === 'new').length}
                </Badge>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Avg. Rating</p>
                  <p className="text-2xl font-bold">4.8</p>
                </div>
                <Star className="h-8 w-8 text-yellow-500 fill-current" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Inquiries List */}
        <div className="space-y-4">
          {inquiries.map((inquiry) => (
            <Card key={inquiry.id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-4">
                    <Avatar>
                      <AvatarImage src={inquiry.avatar} alt={inquiry.inquirerName} />
                      <AvatarFallback>{inquiry.inquirerName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold">{inquiry.inquirerName}</h3>
                        <Badge variant={getStatusVariant(inquiry.status)}>
                          {inquiry.status.charAt(0).toUpperCase() + inquiry.status.slice(1)}
                        </Badge>
                        {inquiry.rating && (
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 text-yellow-500 fill-current" />
                            <span className="text-sm font-medium">{inquiry.rating}</span>
                          </div>
                        )}
                      </div>
                      
                      <p className="text-sm text-muted-foreground">
                        Inquiry for: <span className="font-medium">{inquiry.propertyTitle}</span>
                      </p>
                      
                      <p className="text-sm text-muted-foreground">
                        {new Date(inquiry.date).toLocaleDateString()} • {new Date(inquiry.date).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-muted/50 rounded-lg p-4 mb-4">
                  <p className="text-sm">{inquiry.message}</p>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Mail className="h-4 w-4" />
                      {inquiry.inquirerEmail}
                    </span>
                    <span className="flex items-center gap-1">
                      <Phone className="h-4 w-4" />
                      {inquiry.inquirerPhone}
                    </span>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline">
                      <Eye className="mr-2 h-4 w-4" />
                      View Property
                    </Button>
                    <Button size="sm" variant="outline">
                      <Phone className="mr-2 h-4 w-4" />
                      Call
                    </Button>
                    <Button size="sm">
                      <Mail className="mr-2 h-4 w-4" />
                      Reply
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      </RoleGuard>
    </DashboardLayout>
  );
};

export default PropertyInquiries;