import { useEffect } from 'react';
import { CustomCursor } from './components/CustomCursor';
import { ClientsSection } from './components/ClientsSection';
import { CrayonFilterDefs } from './components/CrayonHighlight';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { MoreVideosSection } from './components/MoreVideosSection';
import { Navbar } from './components/Navbar';
import { SectionDivider } from './components/SectionDivider';
import { TestimonialsSection } from './components/TestimonialsSection';
import { WorkSection } from './components/WorkSection';
import { initCtaGlitch } from './utils/ctaGlitch';

export default function App() {
  useEffect(() => {
    return initCtaGlitch();
  }, []);

  return (
    <div id="top" className="bg-dominant min-h-screen relative overflow-x-clip">
      <CrayonFilterDefs />
      <Navbar />
      <Hero />
      <SectionDivider label="Clients" />
      <ClientsSection />
      <SectionDivider label="Work" />
      <WorkSection />
      <SectionDivider label="Hear from them" />
      <TestimonialsSection />
      <SectionDivider label="More videos" />
      <MoreVideosSection />
      <SectionDivider label="Contact" />
      <Footer />
      <CustomCursor />
    </div>
  );
}
