import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Home, 
  Users, 
  Shield, 
  Award, 
  Target,
  CheckCircle,
  Mail,
  Phone,
  MapPin
} from 'lucide-react';

const About = () => {
  const features = [
    {
      icon: Shield,
      title: "Verified Properties",
      description: "All properties and owners are thoroughly verified for your safety and peace of mind."
    },
    {
      icon: Users,
      title: "Trusted Community",
      description: "Join thousands of satisfied customers who found their perfect homes through our platform."
    },
    {
      icon: Award,
      title: "Quality Assured",
      description: "We maintain high standards and work only with reputable property owners and agencies."
    },
    {
      icon: Target,
      title: "Perfect Match",
      description: "Advanced search and filter options help you find exactly what you're looking for."
    }
  ];

  const team = [
    {
      name: "Rajesh Kumar",
      role: "CEO & Founder",
      image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&h=300&fit=crop",
      description: "10+ years in real estate technology"
    },
    {
      name: "Priya Sharma",
      role: "Head of Operations",
      image: "https://images.unsplash.com/photo-1494790108755-2616b612b5bc?w=300&h=300&fit=crop",
      description: "Expert in property verification and customer success"
    },
    {
      name: "Amit Patel",
      role: "Technology Lead",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop",
      description: "Building innovative solutions for property search"
    }
  ];

  const stats = [
    { number: "50,000+", label: "Properties Listed" },
    { number: "25,000+", label: "Happy Customers" },
    { number: "500+", label: "Verified Agencies" },
    { number: "15+", label: "Cities Covered" }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main>
        {/* Hero Section */}
        <section className="py-16 bg-gradient-hero">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">
              About GharKhoj
            </h1>
            <p className="text-xl text-white/90 max-w-3xl mx-auto">
              We're on a mission to make finding your perfect home simple, safe, and stress-free. 
              Connect with verified property owners and trusted agencies across India.
            </p>
          </div>
        </section>

        {/* Story Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                <div>
                  <h2 className="text-3xl font-bold text-foreground mb-6">Our Story</h2>
                  <p className="text-muted-foreground mb-4 leading-relaxed">
                    Founded in 2020, GharKhoj started with a simple observation: finding a home shouldn't be complicated, 
                    risky, or overwhelming. Too many people were struggling with unreliable listings, unverified owners, 
                    and endless searching without results.
                  </p>
                  <p className="text-muted-foreground mb-4 leading-relaxed">
                    Our founders, having experienced these challenges firsthand, decided to create a platform that puts 
                    trust, transparency, and user experience at its core. Today, we've helped thousands of people find 
                    their perfect homes while building a community of verified property owners and agencies.
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    We believe everyone deserves a safe, comfortable place to call home, and we're committed to making 
                    that journey as smooth as possible.
                  </p>
                </div>
                <div>
                  <img 
                    src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=600&h=400&fit=crop"
                    alt="Modern home interior"
                    className="rounded-lg shadow-elegant"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center text-foreground mb-12">
              Our Impact in Numbers
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {stats.map((stat, index) => (
                <div key={index} className="text-center">
                  <div className="text-3xl md:text-4xl font-bold text-primary mb-2">
                    {stat.number}
                  </div>
                  <div className="text-muted-foreground font-medium">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-4">
                Why Choose GharKhoj?
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                We've built our platform with features that matter most to property seekers and owners
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {features.map((feature, index) => (
                <Card key={index} className="text-center p-6 hover:shadow-feature transition-smooth">
                  <CardContent className="p-0">
                    <div className="bg-gradient-hero p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                      <feature.icon className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-3">
                      {feature.title}
                    </h3>
                    <p className="text-muted-foreground text-sm">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Team Section */}
        <section className="py-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-4">
                Meet Our Team
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Passionate professionals dedicated to revolutionizing the property rental experience
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              {team.map((member, index) => (
                <Card key={index} className="text-center p-6 hover:shadow-feature transition-smooth">
                  <CardContent className="p-0">
                    <img 
                      src={member.image}
                      alt={member.name}
                      className="w-24 h-24 rounded-full mx-auto mb-4 object-cover"
                    />
                    <h3 className="text-lg font-semibold text-foreground mb-1">
                      {member.name}
                    </h3>
                    <div className="text-primary font-medium mb-3">
                      {member.role}
                    </div>
                    <p className="text-muted-foreground text-sm">
                      {member.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-4">
                Our Values
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <div className="text-center">
                <div className="bg-primary/10 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <Shield className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-3">Trust & Safety</h3>
                <p className="text-muted-foreground text-sm">
                  Every property and owner is verified to ensure your safety and security.
                </p>
              </div>

              <div className="text-center">
                <div className="bg-accent/10 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <Users className="w-8 h-8 text-accent" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-3">Community First</h3>
                <p className="text-muted-foreground text-sm">
                  Building a supportive community where everyone finds their perfect home.
                </p>
              </div>

              <div className="text-center">
                <div className="bg-primary/10 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <Award className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-3">Excellence</h3>
                <p className="text-muted-foreground text-sm">
                  Continuously improving our platform to provide the best experience.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 bg-gradient-hero">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
              Ready to Find Your Perfect Home?
            </h2>
            <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
              Join thousands of satisfied customers who found their dream homes with GharKhoj
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="hero" size="lg">
                <Home className="w-5 h-5 mr-2" />
                Find Properties
              </Button>
              <Button variant="outline" size="lg" className="bg-white/10 border-white text-white hover:bg-white hover:text-primary">
                List Your Property
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default About;