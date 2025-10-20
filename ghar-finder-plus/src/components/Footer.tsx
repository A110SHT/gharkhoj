import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Home, Facebook, Twitter, Instagram, Mail, Phone, MapPin } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-foreground text-background">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-1">
            <div className="flex items-center space-x-2 mb-4">
              <div className="bg-gradient-hero p-2 rounded-lg">
                <Home className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold">GharKhoj</h3>
                <p className="text-sm text-background/70">Find Your Perfect Home</p>
              </div>
            </div>
            <p className="text-background/80 text-sm mb-4">
              Connecting property seekers with verified owners and agencies across India. 
              Your dream home is just a search away.
            </p>
            <div className="flex space-x-3">
              <Button variant="ghost" size="icon" className="text-background hover:bg-background/10">
                <Facebook className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" className="text-background hover:bg-background/10">
                <Twitter className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" className="text-background hover:bg-background/10">
                <Instagram className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2">
              <li><Link to="/" className="text-background/80 hover:text-background transition-smooth">Home</Link></li>
              <li><Link to="/properties" className="text-background/80 hover:text-background transition-smooth">Properties</Link></li>
              <li><Link to="/agencies" className="text-background/80 hover:text-background transition-smooth">Agencies</Link></li>
              <li><Link to="/about" className="text-background/80 hover:text-background transition-smooth">About Us</Link></li>
              <li><Link to="/contact" className="text-background/80 hover:text-background transition-smooth">Contact</Link></li>
            </ul>
          </div>

          {/* Services */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Services</h4>
            <ul className="space-y-2">
              <li><a href="#" className="text-background/80 hover:text-background transition-smooth">List Property</a></li>
              <li><a href="#" className="text-background/80 hover:text-background transition-smooth">Property Search</a></li>
              <li><a href="#" className="text-background/80 hover:text-background transition-smooth">Agency Verification</a></li>
              <li><a href="#" className="text-background/80 hover:text-background transition-smooth">Short Stay Bookings</a></li>
              <li><a href="#" className="text-background/80 hover:text-background transition-smooth">Property Management</a></li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Contact Us</h4>
            <div className="space-y-3">
              <div className="flex items-center">
                <Phone className="w-4 h-4 mr-3 text-accent" />
                <span className="text-background/80">+91 98765 43210</span>
              </div>
              <div className="flex items-center">
                <Mail className="w-4 h-4 mr-3 text-accent" />
                <span className="text-background/80">hello@gharkhoj.com</span>
              </div>
              <div className="flex items-start">
                <MapPin className="w-4 h-4 mr-3 text-accent mt-1" />
                <span className="text-background/80">
                  123 Tech Park, <br />
                  Bangalore, Karnataka 560001
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-background/20 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center">
          <p className="text-background/60 text-sm">
            © 2024 GharKhoj. All rights reserved.
          </p>
          <div className="flex space-x-6 mt-4 md:mt-0">
            <a href="#" className="text-background/60 hover:text-background text-sm transition-smooth">
              Privacy Policy
            </a>
            <a href="#" className="text-background/60 hover:text-background text-sm transition-smooth">
              Terms of Service
            </a>
            <a href="#" className="text-background/60 hover:text-background text-sm transition-smooth">
              Cookie Policy
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;