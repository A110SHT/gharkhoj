import React from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Star, 
  MapPin, 
  Phone, 
  Mail, 
  Globe, 
  Building,
  Users,
  CheckCircle,
  Award
} from 'lucide-react';

const Agencies = () => {
  const agencies = [
    {
      id: 1,
      name: "Sky Homes",
      logo: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=200&h=200&fit=crop",
      description: "Premier real estate agency specializing in luxury properties and premium locations across Bangalore.",
      rating: 4.8,
      reviews: 124,
      properties: 45,
      verified: true,
      established: 2018,
      location: "Koramangala, Bangalore",
      phone: "+91 98765 43210",
      email: "contact@skyhomes.com",
      website: "www.skyhomes.com",
      specialties: ["Luxury Properties", "Commercial", "Residential"],
      badges: ["Top Rated", "Verified", "Premium Partner"]
    },
    {
      id: 2,
      name: "Urban Living",
      logo: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=200&h=200&fit=crop",
      description: "Modern property solutions for urban professionals seeking quality homes in prime locations.",
      rating: 4.6,
      reviews: 89,
      properties: 32,
      verified: true,
      established: 2020,
      location: "HSR Layout, Bangalore",
      phone: "+91 98765 43211",
      email: "hello@urbanliving.com",
      website: "www.urbanliving.com",
      specialties: ["Studio Apartments", "Shared Living", "Co-living"],
      badges: ["Verified", "Quick Response"]
    },
    {
      id: 3,
      name: "Premium Stays",
      logo: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=200&h=200&fit=crop",
      description: "Exclusive collection of premium properties and luxury accommodations for discerning clients.",
      rating: 4.9,
      reviews: 76,
      properties: 28,
      verified: true,
      established: 2015,
      location: "Whitefield, Bangalore",
      phone: "+91 98765 43212",
      email: "info@premiumstays.com",
      website: "www.premiumstays.com",
      specialties: ["Luxury Villas", "Premium Apartments", "Serviced Apartments"],
      badges: ["Top Rated", "Verified", "Luxury Specialist"]
    },
    {
      id: 4,
      name: "Easy Stay",
      logo: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=200&h=200&fit=crop",
      description: "Affordable housing solutions for students and young professionals with flexible terms.",
      rating: 4.4,
      reviews: 156,
      properties: 78,
      verified: true,
      established: 2019,
      location: "Electronic City, Bangalore",
      phone: "+91 98765 43213",
      email: "support@easystay.com",
      website: "www.easystay.com",
      specialties: ["Budget Housing", "Student Accommodation", "PG Services"],
      badges: ["Verified", "Budget Friendly", "Student Preferred"]
    },
    {
      id: 5,
      name: "Villa Homes",
      logo: "https://images.unsplash.com/photo-1582407947304-fd86f028f716?w=200&h=200&fit=crop",
      description: "Specialists in independent houses and villas for families seeking spacious living.",
      rating: 4.7,
      reviews: 43,
      properties: 19,
      verified: true,
      established: 2017,
      location: "Sarjapur Road, Bangalore",
      phone: "+91 98765 43214",
      email: "contact@villahomes.com",
      website: "www.villahomes.com",
      specialties: ["Independent Houses", "Villas", "Family Homes"],
      badges: ["Verified", "Family Specialist"]
    },
    {
      id: 6,
      name: "Student Housing",
      logo: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=200&h=200&fit=crop",
      description: "Dedicated to providing safe and affordable accommodation for students and interns.",
      rating: 4.2,
      reviews: 203,
      properties: 95,
      verified: false,
      established: 2021,
      location: "BTM Layout, Bangalore",
      phone: "+91 98765 43215",
      email: "info@studenthousing.com",
      website: "www.studenthousing.com",
      specialties: ["Student Housing", "Shared Rooms", "Mess Facilities"],
      badges: ["Student Friendly", "Affordable"]
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Verified Property Agencies
          </h1>
          <p className="text-lg text-muted-foreground">
            Connect with trusted property agencies and experienced real estate professionals
          </p>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="text-center p-4">
            <div className="text-2xl font-bold text-primary mb-1">{agencies.length}</div>
            <div className="text-sm text-muted-foreground">Total Agencies</div>
          </Card>
          <Card className="text-center p-4">
            <div className="text-2xl font-bold text-accent mb-1">{agencies.filter(a => a.verified).length}</div>
            <div className="text-sm text-muted-foreground">Verified Agencies</div>
          </Card>
          <Card className="text-center p-4">
            <div className="text-2xl font-bold text-primary mb-1">{agencies.reduce((sum, a) => sum + a.properties, 0)}</div>
            <div className="text-sm text-muted-foreground">Total Properties</div>
          </Card>
          <Card className="text-center p-4">
            <div className="text-2xl font-bold text-accent mb-1">4.6</div>
            <div className="text-sm text-muted-foreground">Avg Rating</div>
          </Card>
        </div>

        {/* Agencies Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {agencies.map((agency) => (
            <Card key={agency.id} className="group hover:shadow-feature transition-smooth overflow-hidden">
              <CardContent className="p-6">
                {/* Agency Header */}
                <div className="flex items-start gap-4 mb-4">
                  <img 
                    src={agency.logo} 
                    alt={`${agency.name} logo`}
                    className="w-16 h-16 rounded-lg object-cover"
                  />
                  <div className="flex-1">
                    <Link to={`/agency/${agency.id}`}>
                      <h3 className="text-xl font-semibold text-foreground mb-1 hover:text-primary transition-smooth">
                        {agency.name}
                      </h3>
                    </Link>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        <span className="text-sm font-medium">{agency.rating}</span>
                        <span className="text-xs text-muted-foreground">({agency.reviews})</span>
                      </div>
                      {agency.verified && (
                        <Badge variant="secondary" className="text-xs">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Verified
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-1 mb-4">
                  {agency.badges.map((badge) => (
                    <Badge key={badge} variant="outline" className="text-xs">
                      {badge === "Top Rated" && <Award className="w-3 h-3 mr-1" />}
                      {badge}
                    </Badge>
                  ))}
                </div>

                {/* Description */}
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                  {agency.description}
                </p>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 mb-4 p-3 bg-secondary/30 rounded-lg">
                  <div className="text-center">
                    <div className="text-lg font-semibold text-primary">{agency.properties}</div>
                    <div className="text-xs text-muted-foreground">Properties</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-semibold text-accent">Since {agency.established}</div>
                    <div className="text-xs text-muted-foreground">Established</div>
                  </div>
                </div>

                {/* Location */}
                <div className="flex items-center text-muted-foreground mb-4">
                  <MapPin className="w-4 h-4 mr-2" />
                  <span className="text-sm">{agency.location}</span>
                </div>

                {/* Specialties */}
                <div className="mb-4">
                  <div className="text-sm font-medium text-foreground mb-2">Specialties:</div>
                  <div className="flex flex-wrap gap-1">
                    {agency.specialties.map((specialty) => (
                      <Badge key={specialty} variant="outline" className="text-xs">
                        {specialty}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Contact Actions */}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1">
                    <Phone className="w-4 h-4 mr-2" />
                    Call
                  </Button>
                  <Button variant="cta" size="sm" className="flex-1">
                    <Mail className="w-4 h-4 mr-2" />
                    Email
                  </Button>
                </div>

                {/* Visit Profile */}
                <Link to={`/agency/${agency.id}`}>
                  <Button variant="ghost" className="w-full mt-3 text-primary hover:text-primary">
                    <Building className="w-4 h-4 mr-2" />
                    View Agency Profile
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* CTA Section */}
        <div className="text-center mt-12 p-8 bg-gradient-hero rounded-xl">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
            Are you a Property Agency?
          </h2>
          <p className="text-white/80 mb-6 max-w-2xl mx-auto">
            Join our platform to reach thousands of property seekers and grow your business with our verified agency program.
          </p>
          <Button variant="hero" size="lg">
            Register Your Agency
          </Button>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Agencies;