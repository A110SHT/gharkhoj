import React from 'react';
import { useParams, Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  MapPin, 
  Bed, 
  Bath, 
  Heart,
  Star,
  Phone,
  MessageSquare,
  ArrowLeft,
  Share2,
  Calendar,
  CheckCircle,
  Wifi,
  Car,
  Utensils
} from 'lucide-react';

const PropertyDetail = () => {
  const { id } = useParams();

  // Mock property data - in real app, fetch based on id
  const property = {
    id: 1,
    title: "Spacious 2BHK Near Metro Station",
    location: "Koramangala, Bangalore",
    fullAddress: "123 Main Street, 4th Block, Koramangala, Bangalore - 560034",
    price: "₹25,000",
    period: "/month",
    rating: 4.8,
    reviews: 24,
    images: [
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&h=600&fit=crop"
    ],
    amenities: [
      { name: "WiFi", icon: Wifi, available: true },
      { name: "Parking", icon: Car, available: true },
      { name: "Kitchen", icon: Utensils, available: true },
      { name: "Furnished", icon: CheckCircle, available: true }
    ],
    verified: true,
    featured: true,
    owner: {
      name: "Sky Homes",
      type: "Agency",
      rating: 4.8,
      properties: 45,
      phone: "+91 98765 43210",
      responseTime: "Usually responds within 2 hours"
    },
    bedrooms: 2,
    bathrooms: 2,
    area: "1200 sq ft",
    description: "Beautiful 2BHK apartment with modern amenities and excellent connectivity. This fully furnished property features spacious rooms, contemporary design, and is located in one of Bangalore's most sought-after neighborhoods. Perfect for working professionals and small families.",
    features: [
      "24/7 Security",
      "Power Backup",
      "Water Supply",
      "Lift Available",
      "Gym Access",
      "Swimming Pool",
      "Children's Play Area",
      "Visitor Parking"
    ],
    nearby: [
      { name: "Metro Station", distance: "200m" },
      { name: "Shopping Mall", distance: "500m" },
      { name: "Hospital", distance: "1km" },
      { name: "School", distance: "800m" },
      { name: "Bus Stop", distance: "100m" }
    ],
    availableFrom: "15 Jan 2024",
    deposit: "₹50,000",
    maintenance: "₹2,000/month"
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <div className="mb-6">
          <Link to="/properties">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Properties
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Image Gallery */}
            <div className="mb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <img 
                    src={property.images[0]} 
                    alt={property.title}
                    className="w-full h-80 object-cover rounded-lg"
                  />
                </div>
                {property.images.slice(1, 4).map((image, index) => (
                  <img 
                    key={index}
                    src={image} 
                    alt={`${property.title} ${index + 2}`}
                    className="w-full h-40 object-cover rounded-lg"
                  />
                ))}
              </div>
            </div>

            {/* Property Info */}
            <Card className="mb-6">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                      {property.title}
                    </h1>
                    <div className="flex items-center text-muted-foreground mb-2">
                      <MapPin className="w-4 h-4 mr-1" />
                      <span>{property.fullAddress}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        <span className="font-medium">{property.rating}</span>
                        <span className="text-muted-foreground">({property.reviews} reviews)</span>
                      </div>
                      {property.verified && (
                        <Badge variant="secondary">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Verified
                        </Badge>
                      )}
                      {property.featured && (
                        <Badge className="bg-gradient-accent">
                          Featured
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon">
                      <Heart className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="icon">
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Property Details */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 p-4 bg-secondary/30 rounded-lg">
                  <div className="text-center">
                    <Bed className="w-6 h-6 mx-auto mb-1 text-primary" />
                    <div className="font-semibold">{property.bedrooms}</div>
                    <div className="text-sm text-muted-foreground">Bedrooms</div>
                  </div>
                  <div className="text-center">
                    <Bath className="w-6 h-6 mx-auto mb-1 text-primary" />
                    <div className="font-semibold">{property.bathrooms}</div>
                    <div className="text-sm text-muted-foreground">Bathrooms</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-semibold text-primary">{property.area}</div>
                    <div className="text-sm text-muted-foreground">Area</div>
                  </div>
                  <div className="text-center">
                    <Calendar className="w-6 h-6 mx-auto mb-1 text-primary" />
                    <div className="font-semibold">Available</div>
                    <div className="text-sm text-muted-foreground">Now</div>
                  </div>
                </div>

                {/* Price Info */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 border rounded-lg">
                  <div>
                    <div className="text-sm text-muted-foreground mb-1">Monthly Rent</div>
                    <div className="text-2xl font-bold text-primary">{property.price}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground mb-1">Security Deposit</div>
                    <div className="text-lg font-semibold">{property.deposit}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground mb-1">Maintenance</div>
                    <div className="text-lg font-semibold">{property.maintenance}</div>
                  </div>
                </div>

                {/* Description */}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold mb-3">Description</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {property.description}
                  </p>
                </div>

                {/* Amenities */}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold mb-3">Amenities</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {property.amenities.map((amenity, index) => (
                      <div key={index} className="flex items-center gap-2 p-2 rounded-lg bg-secondary/30">
                        <amenity.icon className="w-4 h-4 text-primary" />
                        <span className="text-sm">{amenity.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Features */}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold mb-3">Building Features</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {property.features.map((feature, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span className="text-sm">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Nearby */}
                <div>
                  <h3 className="text-lg font-semibold mb-3">Nearby Places</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {property.nearby.map((place, index) => (
                      <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-secondary/30">
                        <span className="text-sm">{place.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {place.distance}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div>
            {/* Contact Card */}
            <Card className="sticky top-8">
              <CardContent className="p-6">
                <div className="text-center mb-4">
                  <h3 className="text-lg font-semibold mb-2">Interested in this property?</h3>
                  <p className="text-sm text-muted-foreground">Contact the owner for more details</p>
                </div>

                {/* Owner Info */}
                <div className="mb-6 p-4 bg-secondary/30 rounded-lg">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 bg-gradient-hero rounded-full flex items-center justify-center">
                      <span className="text-white font-semibold text-lg">
                        {property.owner.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <div className="font-semibold">{property.owner.name}</div>
                      <div className="text-sm text-muted-foreground">{property.owner.type}</div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div className="text-center">
                      <div className="font-semibold text-primary">{property.owner.rating}</div>
                      <div className="text-xs text-muted-foreground">Rating</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-accent">{property.owner.properties}</div>
                      <div className="text-xs text-muted-foreground">Properties</div>
                    </div>
                  </div>
                  
                  <div className="text-xs text-muted-foreground text-center">
                    {property.owner.responseTime}
                  </div>
                </div>

                {/* Contact Actions */}
                <div className="space-y-3">
                  <Button variant="cta" className="w-full" size="lg">
                    <Phone className="w-4 h-4 mr-2" />
                    Call Now
                  </Button>
                  <Button variant="outline" className="w-full">
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Send Message
                  </Button>
                  <Button variant="outline" className="w-full">
                    Schedule Visit
                  </Button>
                </div>

                {/* Safety Note */}
                <div className="mt-6 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="text-sm text-yellow-800">
                    <strong>Safety Tip:</strong> Always verify property details and owner credentials before making any payments.
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default PropertyDetail;