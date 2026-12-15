import { useEffect } from 'react';
import { ArrowCursor } from './components/ArrowCursor';
import { ClientsSection } from './components/ClientsSection';
import { CrayonFilterDefs } from './components/CrayonHighlight';
import { DotField } from './components/DotField';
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
      <DotField />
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
      <ArrowCursor />
    </div>
  );
}
