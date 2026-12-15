import Closing from './components/Closing';
import Creators from './components/Creators';
import Hero from './components/Hero';
import MoreWork from './components/MoreWork';
import Reviews from './components/Reviews';
import Topbar from './components/Topbar';
import Work from './components/Work';
import { Divider } from './components/fx';

export default function App() {
  return (
    <>
      <Topbar />
      <main>
        <Hero />
        <Creators />
        <Divider />
        <Work />
        <Divider />
        <Reviews />
        <Divider />
        <MoreWork />
      </main>
      <Closing />
    </>
  );
}
