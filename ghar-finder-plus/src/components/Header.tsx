import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Home, Menu, User, LayoutDashboard } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const Header = () => {
  const { isAuthenticated } = useAuth();
  return (
    <header className="bg-background/95 backdrop-blur-sm border-b shadow-card sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <div className="bg-gradient-hero p-2 rounded-lg">
              <Home className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">GharKhoj</h1>
              <p className="text-xs text-muted-foreground">Find Your Perfect Home</p>
            </div>
          </div>

          {/* Navigation - Desktop */}
          <nav className="hidden md:flex items-center space-x-6">
            <Link to="/" className="text-foreground hover:text-primary transition-smooth">Home</Link>
            <Link to="/properties" className="text-foreground hover:text-primary transition-smooth">Properties</Link>
            <Link to="/agencies" className="text-foreground hover:text-primary transition-smooth">Agencies</Link>
            <Link to="/about" className="text-foreground hover:text-primary transition-smooth">About</Link>
          </nav>

          {/* Action Buttons */}
          <div className="flex items-center space-x-3">
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button variant="default" size="sm" className="hidden md:flex">
                  <LayoutDashboard className="w-4 h-4 mr-2" />
                  Dashboard
                </Button>
              </Link>
            ) : (
              <Link to="/login">
                <Button variant="outline" size="sm" className="hidden md:flex">
                  <User className="w-4 h-4 mr-2" />
                  Sign In
                </Button>
              </Link>
            )}
            <Link to="/signup">
              <Button variant="cta" size="sm">
                List Property
              </Button>
            </Link>
            
            {/* Mobile Menu Button */}
            <div className="md:hidden">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Open menu">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right">
                  <div className="flex flex-col space-y-4">
                    <nav className="flex flex-col space-y-3">
                      <Link to="/" className="text-foreground hover:text-primary transition-smooth">Home</Link>
                      <Link to="/properties" className="text-foreground hover:text-primary transition-smooth">Properties</Link>
                      <Link to="/agencies" className="text-foreground hover:text-primary transition-smooth">Agencies</Link>
                      <Link to="/about" className="text-foreground hover:text-primary transition-smooth">About</Link>
                    </nav>
                    <div className="border-t pt-4">
                      {isAuthenticated ? (
                        <Link to="/dashboard">
                          <Button variant="default" size="sm" className="w-full">
                            <LayoutDashboard className="w-4 h-4 mr-2" />
                            Dashboard
                          </Button>
                        </Link>
                      ) : (
                        <Link to="/login">
                          <Button variant="outline" size="sm" className="w-full">
                            <User className="w-4 h-4 mr-2" />
                            Sign In
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;