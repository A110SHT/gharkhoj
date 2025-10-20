import React from 'react';
import { Home, Users, Building, CheckCircle } from 'lucide-react';

const StatsSection = () => {
  const stats = [
    {
      icon: Home,
      value: "5,000+",
      label: "Active Properties",
      color: "text-primary"
    },
    {
      icon: Users,
      value: "25,000+",
      label: "Happy Customers",
      color: "text-accent"
    },
    {
      icon: Building,
      value: "500+",
      label: "Verified Agencies",
      color: "text-primary-glow"
    },
    {
      icon: CheckCircle,
      value: "98%",
      label: "Satisfaction Rate",
      color: "text-accent-glow"
    }
  ];

  return (
    <section className="py-16 bg-gradient-hero">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Trusted by Thousands
          </h2>
          <p className="text-xl text-white/80 max-w-2xl mx-auto">
            Join our growing community of property seekers and owners
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 hover:bg-white/20 transition-smooth">
                <stat.icon className="w-8 h-8 text-white mx-auto mb-4" />
                <div className="text-3xl md:text-4xl font-bold text-white mb-2">
                  {stat.value}
                </div>
                <div className="text-white/80 font-medium">
                  {stat.label}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsSection;