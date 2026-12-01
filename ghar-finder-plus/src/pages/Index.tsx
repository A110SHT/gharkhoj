import React, { useEffect, useState } from 'react';
import Header from '@/components/Header';
import HeroSection from '@/components/HeroSection';
import PropertyCategories from '@/components/PropertyCategories';
import FeaturedProperties from '@/components/FeaturedProperties';
import PopularAreas from '@/components/PopularAreas';
import RecentProperties from '@/components/RecentProperties';
import StatsSection from '@/components/StatsSection';
import Testimonials from '@/components/Testimonials';
import Footer from '@/components/Footer';
import api from '@/services/api';

const Index = () => {
  const [settings, setSettings] = useState<{
    banner: {
      mediaType: 'image' | 'video';
      url: string;
      title?: string;
      subtitle?: string;
      ctaLabel?: string;
      ctaUrl?: string;
    };
    popularAreas: string[];
    propertyTiles: Array<{
      typeKey: string;
      label?: string;
      showCount: boolean;
      imageUrl?: string;
    }>;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const s = await api.home.getSettings();
        if (!active) return;
        setSettings(s);
      } catch {
        // swallow errors; components will fallback gracefully
      }
    };
    load();
    return () => { active = false; };
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <HeroSection banner={settings?.banner} />
        <PropertyCategories tiles={settings?.propertyTiles} />
        <FeaturedProperties />
        <PopularAreas areas={settings?.popularAreas} />
        <RecentProperties />
        <StatsSection />
        <Testimonials />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
