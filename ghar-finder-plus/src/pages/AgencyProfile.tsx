import React from 'react';
import { useParams, Link } from 'react-router-dom';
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
  Award,
  ArrowLeft,
  Share2,
  Bed,
  Bath,
  Heart,
  MessageSquare
} from 'lucide-react';

const AgencyProfile = () => {
  const { id } = useParams();

  // Mock agency data - in real app, fetch based on id
  const agency = {
    id: 1,
    name: "Sky Homes",
    logo: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=200&h=200&fit=crop",
    cover: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&h=400&fit=crop",
    description: "Premier real estate agency specializing in luxury properties and premium locations across Bangalore. We have been serving customers for over 6 years with dedication and transparency.",
    rating: 4.8,
    reviews: 124,
    properties: 45,
    verified: true,
    established: 2018,
    location: "Koramangala, Bangalore",
    fullAddress: "456 Business Plaza, 5th Block, Koramangala, Bangalore - 560095",
    phone: "+91 98765 43210",
    email: "contact@skyhomes.com",
    website: "www.skyhomes.com",
    specialties: ["Luxury Properties", "Commercial", "Residential"],
    badges: ["Top Rated", "Verified", "Premium Partner"],
    services: [
      "Property Consultation",
      "Home Loans Assistance", 
      "Legal Documentation",
      "Property Verification",
      "Interior Design",
      "Property Management"
    ],
    certifications: [
      "RERA Certified",
      "ISO 9001:2015",
      "CREDAI Member",
      "Real Estate Excellence Award 2023"
    ]
  };

  const properties = [
    {
      id: 1,
      title: "Spacious 2BHK Near Metro Station",
      location: "Koramangala, Bangalore",
      price: "₹25,000",
      period: "/month",
      image: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400&h=300&fit=crop",
      bedrooms: 2,
      bathrooms: 2,
      area: "1200 sq ft",
      featured: true
    },
    {
      id: 2,
      title: "Luxury 3BHK Villa",
      location: "Whitefield, Bangalore",
      price: "₹65,000",
      period: "/month",
      image: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=400&h=300&fit=crop",
      bedrooms: 3,
      bathrooms: 3,
      area: "2200 sq ft",
      featured: true
    },
    {
      id: 3,
      title: "Modern 1BHK Apartment",
      location: "HSR Layout, Bangalore",
      price: "₹18,000",
      period: "/month",
      image: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400&h=300&fit=crop",
      bedrooms: 1,
      bathrooms: 1,
      area: "700 sq ft",
      featured: false
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main>
        {/* Back Button */}
        <div className="container mx-auto px-4 py-4">
          <Link to="/agencies">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Agencies
            </Button>
          </Link>
        </div>

        {/* Agency Header */}
        <section className="relative">
          {/* Cover Image */}
          <div className="h-64 md:h-80 relative overflow-hidden">
            <img 
              src={agency.cover}
              alt={`${agency.name} office`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            
            {/* Actions */}
            <div className="absolute top-4 right-4 flex gap-2">
              <Button variant="outline" size="icon" className="bg-white/20 border-white/30 text-white hover:bg-white/30">
                <Heart className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon" className="bg-white/20 border-white/30 text-white hover:bg-white/30">
                <Share2 className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Agency Info */}
          <div className="container mx-auto px-4">
            <div className="relative -mt-20 mb-8">
              <Card className="p-6">
                <div className="flex flex-col md:flex-row gap-6">
                  <img 
                    src={agency.logo}
                    alt={`${agency.name} logo`}
                    className="w-24 h-24 rounded-lg object-cover"
                  />
                  
                  <div className="flex-1">
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                      <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                          {agency.name}
                        </h1>
                        <div className="flex items-center gap-4 mb-3">
                          <div className="flex items-center gap-1">
                            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                            <span className="font-medium">{agency.rating}</span>
                            <span className="text-muted-foreground">({agency.reviews} reviews)</span>
                          </div>
                          {agency.verified && (
                            <Badge variant="secondary">
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Verified
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center text-muted-foreground mb-3">
                          <MapPin className="w-4 h-4 mr-1" />
                          <span>{agency.location}</span>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3">
                        <Button variant="cta">
                          <Phone className="w-4 h-4 mr-2" />
                          Call Agency
                        </Button>
                        <Button variant="outline">
                          <MessageSquare className="w-4 h-4 mr-2" />
                          Send Message
                        </Button>
                      </div>
                    </div>

                    {/* Badges */}
                    <div className="flex flex-wrap gap-2">
                      {agency.badges.map((badge) => (
                        <Badge key={badge} variant="outline" className="text-xs">
                          {badge === "Top Rated" && <Award className="w-3 h-3 mr-1" />}
                          {badge}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* Agency Details */}
        <section className="container mx-auto px-4 pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* About */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-semibold text-foreground mb-4">About {agency.name}</h2>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    {agency.description}
                  </p>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-secondary/30 rounded-lg">
                    <div className="text-center">
                      <div className="text-xl font-bold text-primary">{agency.properties}</div>
                      <div className="text-sm text-muted-foreground">Properties</div>
                    </div>
                    <div className="text-center">
                      <div className="text-xl font-bold text-accent">{new Date().getFullYear() - agency.established}+</div>
                      <div className="text-sm text-muted-foreground">Years</div>
                    </div>
                    <div className="text-center">
                      <div className="text-xl font-bold text-primary">{agency.reviews}</div>
                      <div className="text-sm text-muted-foreground">Reviews</div>
                    </div>
                  </div>

                  {/* Specialties */}
                  <div className="mb-6">
                    <h3 className="font-semibold text-foreground mb-3">Specialties</h3>
                    <div className="flex flex-wrap gap-2">
                      {agency.specialties.map((specialty) => (
                        <Badge key={specialty} variant="outline">
                          {specialty}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Services */}
                  <div>
                    <h3 className="font-semibold text-foreground mb-3">Services Offered</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {agency.services.map((service) => (
                        <div key={service} className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span className="text-sm">{service}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Properties */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold text-foreground">Featured Properties</h2>
                    <Link to="/properties">
                      <Button variant="outline" size="sm">
                        View All Properties
                      </Button>
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {properties.slice(0, 4).map((property) => (
                      <Card key={property.id} className="group hover:shadow-card transition-smooth">
                        <div className="relative overflow-hidden">
                          <img 
                            src={property.image}
                            alt={property.title}
                            className="w-full h-48 object-cover group-hover:scale-105 transition-smooth"
                          />
                          {property.featured && (
                            <Badge className="absolute top-3 left-3 bg-gradient-accent">
                              Featured
                            </Badge>
                          )}
                        </div>
                        <CardContent className="p-4">
                          <Link to={`/property/${property.id}`}>
                            <h3 className="font-semibold text-foreground mb-2 hover:text-primary transition-smooth line-clamp-1">
                              {property.title}
                            </h3>
                          </Link>
                          <div className="flex items-center text-muted-foreground mb-3">
                            <MapPin className="w-3 h-3 mr-1" />
                            <span className="text-sm">{property.location}</span>
                          </div>
                          
                          <div className="flex items-center gap-3 mb-3 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Bed className="w-3 h-3" />
                              <span>{property.bedrooms}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Bath className="w-3 h-3" />
                              <span>{property.bathrooms}</span>
                            </div>
                            <span>{property.area}</span>
                          </div>

                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-lg font-bold text-primary">{property.price}</span>
                              <span className="text-muted-foreground">{property.period}</span>
                            </div>
                            <Button variant="outline" size="sm">
                              Contact
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Contact Info */}
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-semibold text-foreground mb-4">Contact Information</h3>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <Phone className="w-4 h-4 text-primary" />
                      <span className="text-sm">{agency.phone}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-primary" />
                      <span className="text-sm">{agency.email}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Globe className="w-4 h-4 text-primary" />
                      <span className="text-sm">{agency.website}</span>
                    </div>
                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-primary mt-1" />
                      <span className="text-sm">{agency.fullAddress}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Certifications */}
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-semibold text-foreground mb-4">Certifications & Awards</h3>
                  <div className="space-y-2">
                    {agency.certifications.map((cert) => (
                      <div key={cert} className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-accent" />
                        <span className="text-sm">{cert}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-semibold text-foreground mb-4">Quick Actions</h3>
                  <div className="space-y-3">
                    <Button variant="cta" className="w-full">
                      <Phone className="w-4 h-4 mr-2" />
                      Call Now
                    </Button>
                    <Button variant="outline" className="w-full">
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Send Message
                    </Button>
                    <Button variant="outline" className="w-full">
                      <Building className="w-4 h-4 mr-2" />
                      View All Properties
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default AgencyProfile;