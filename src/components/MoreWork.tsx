import { VIDEOS } from '../data/content';
import { Reveal, SectionTitle, VideoThumb } from './ui';

const IDS = ['Azr4fHfz0vY', 'wWHqjCgNnB0', 'cXDtGlm8qas', '36uGaOO0BPY', 'j3OAPYuMq7s', 'I7xN1RP9zKw'];

export default function MoreWork() {
  return (
    <section id="more" className="relative px-4 pt-10 pb-24 sm:px-5">
      <SectionTitle before="More" clip="videos" />
      <Reveal className="brackets relative mx-auto mt-12 max-w-[1180px] p-3 sm:p-4">
        <span aria-hidden="true" className="br br-tl" />
        <span aria-hidden="true" className="br br-tr" />
        <span aria-hidden="true" className="br br-bl" />
        <span aria-hidden="true" className="br br-br" />
        <div className="grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-3">
          {IDS.map((id) => (
            <VideoThumb key={id} video={VIDEOS.find((v) => v.id === id)!} rounded="rounded-[12px]" playSize={50} />
          ))}
        </div>
      </Reveal>
    </section>
  );
}
