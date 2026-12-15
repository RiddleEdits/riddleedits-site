import Creators from './components/Creators';
import { Faq, FinalCta } from './components/Closing';
import Hero from './components/Hero';
import MoreWork from './components/MoreWork';
import Reviews from './components/Reviews';
import Topbar from './components/Topbar';
import Work from './components/Work';

export default function App() {
  return (
    <>
      <Topbar />
      <main>
        <Hero />
        <Creators />
        <Work />
        <Reviews />
        <MoreWork />
        <Faq />
      </main>
      <FinalCta />
    </>
  );
}
