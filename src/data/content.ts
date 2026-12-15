export interface VideoProof {
  src?: string | string[];
  alt?: string | string[];
  inline?: boolean;
  /** A real message from the creator, shown as a quote card instead of a screenshot */
  quote?: string;
}

export interface ShowcaseVideo {
  id: string;
  title: string;
  client: string;
  avatar?: string;
  subs?: string;
  views?: string;
  outlier?: string;
  growth?: string;
  testimonial?: string;
  proof?: VideoProof;
  vfxOnly?: boolean;
}

export interface ClientItem {
  name: string;
  subs: string;
  avatar: string;
}

export interface TestimonialVideo {
  src?: string;
  poster?: string;
  youtubeId?: string;
}

export interface TestimonialItem {
  /** Colour of the card's left edge, picked from the channel picture */
  accent?: string;
  name: string;
  video?: TestimonialVideo | null;
  quote: string;
  subs?: string;
  verified?: boolean;
  avatar: string;
  photo?: string;
  objectPosition?: string;
  scale?: number;
}

/** YouTube channel picture at 400px. */
const yt3 = (key: string) => `https://yt3.googleusercontent.com/${key}=s400-c-k-c0x00ffffff-no-rj`;

const AV = {
  rageelixir: yt3('YKqjX3b37xpXZNRX5xY5nqeFTP8R8X2UX3Vxah-u84i1_6yvZjrwH90C0affSTwAEakZzULizg'),
  ktg: yt3('J7l-6TDnkaB63-l77isom6M7Pq7obG0qFeH_6x3XDjDN6I3Y80uksFta1ajed-kK6cjifTod'),
  mia: yt3('afCdQKsP1G9yorabKGbm-ZK3OjnibnpJ0d4qB98EjxOhKzTmw7ZlBJ3qVyhLXgSr7zcJnZ7kMQ'),
  miloblox: yt3('naQkUMaFAmApAUAJiJVVsIdS1WFTsru5ONLEIujKSPf-Gbf68CdXGq1gTuBc8mrNbWbuHrEgrQ'),
  kwil: yt3('z8LprHfmInJ4ETUks7V5Bg_buNGEkkYDqJtWWKu9nK91DJ0YxoGGAcZpGTQEEz8q_5-BTWXbDaI'),
  sharktactics: yt3('2YYGNbAbclSvaYQObeDL6B3DQXPBqFdB0A1J-zRT2OB3oHmiMOfJHBRQ2RdVTzM4eL31lsBYaw'),
  beckblox: yt3('FKMtdFiAhscrQEGdf9GIuU_lIB_5FVrz89h09efMShCBk_UN-99o_1RHlzFDz_UZNhgdrAiCLw'),
  daltyn: yt3('eDaAq4Zupq6F40xEzsXQZKDBWaeFkZK33EG2Bad7lgmvoUQ2cWs_TeKIH0dcT25jTR1xJHAlrsk'),
  doodle: yt3('PWkzEu4PoM_HqDpcVo-KqA9JUhtnZUXNzDidXNJrGpyfSX2j2YEO9pROA8mg9lTb3qY_QB4KeoQ')
};

export const SHOWREEL_ID = '5EAMyKkARdA';

export const HERO_CONTENT = {
  badge: '',
  headline: {
    line1: 'Editing',
    line2: 'Intentionally.',
  },
  subheadline: 'Hire someone with your vision.',
  stat: {
    value: '50M+',
    label: "views on videos I've edited",
  },
};

export const CTA_CONFIG = {
  text: 'Work with me',
  link: 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ1i59Eaq-oPaBmzgbslQ6Wxd5GeDzb9uRUKhL2o75jZic2mTDZdGS4_Lb0-iCAVUeG0oaJhzgW-',
};

export const FEATURED_VIDEO: ShowcaseVideo = {
  id: 'brd95v_7SMs',
  title: 'I Spent 1000 DAYS In Steal a Brainrot!',
  client: 'BeckBlox',
  views: '2.2M',
};

export const WORK_VIDEOS: ShowcaseVideo[] = [
  {
    id: 'hbrOQRLRL_E',
    title: 'I Busted 21 Myths in Rivals SUMMER UPDATE!',
    client: 'MiloBlox',
    avatar: AV.miloblox,
    subs: '482K',
    proof: {
      quote: 'Not even gonna lie, this dude is underrated.',
    },
  },
  {
    id: 'Z5IkrpwLtHU',
    title: '$0 to $100 Trillion But My Brainrots GROW UP!',
    client: 'BeckBlox',
    avatar: AV.beckblox,
    subs: '188K',
    views: '3.4M',
    outlier: '11x',
    proof: {
      inline: true,
      quote: 'This is so much better than I expected. You cooked.',
    },
  },
  {
    id: 'rJdJbEmO-ko',
    title: 'GTA 5, But We Have INFINITE STARS..',
    client: 'Doodle Arkey Plays',
    avatar: AV.doodle,
    subs: '120K',
    views: '471K',
  },
];

export const MORE_VIDEOS: ShowcaseVideo[] = [
  { id: 'Azr4fHfz0vY', title: 'Surviving 100 Days in a Zombie Apocalypse..', client: 'Doodle Arkey Plays', avatar: AV.doodle },
  { id: 'wWHqjCgNnB0', title: 'YOUNGEST PRO CLAN vs YOUTUBER CLAN in Roblox Rivals!', client: 'SharkTactics', avatar: AV.sharktactics },
  { id: 'cXDtGlm8qas', title: 'I Spent $25,000 On Steal A Brainrot Accounts!', client: 'BeckBlox', avatar: AV.beckblox },
  { id: '36uGaOO0BPY', title: 'I Busted 19 Myths in Roblox Rivals UPDATE!', client: 'MiloBlox', avatar: AV.miloblox },
  { id: 'j3OAPYuMq7s', title: 'I Made NPCs Remember Everything to Troll My Friend', client: 'Doodle Arkey Plays', avatar: AV.doodle },
  { id: 'I7xN1RP9zKw', title: 'MY NEW AVATAR...', client: 'KTG Gaming', avatar: AV.ktg },
];

export const FEATURED_CLIENT_NAMES = [
  'RageElixir',
  'KTG Gaming',
  'Mia',
  'MiloBlox',
  'Kwil',
  'SharkTactics',
  'BeckBlox',
  'Doodle Arkey Plays',
];

export const MORE_STACK_NAMES = ['Daltyn'];

export const CLIENTS: ClientItem[] = [
  { name: 'RageElixir', subs: '7.64M', avatar: AV.rageelixir },
  { name: 'KTG Gaming', subs: '1.61M', avatar: AV.ktg },
  { name: 'Mia', subs: '769K', avatar: AV.mia },
  { name: 'MiloBlox', subs: '482K', avatar: AV.miloblox },
  { name: 'Kwil', subs: '441K', avatar: AV.kwil },
  { name: 'SharkTactics', subs: '362K', avatar: AV.sharktactics },
  { name: 'BeckBlox', subs: '188K', avatar: AV.beckblox },
  { name: 'Daltyn', subs: '127K', avatar: AV.daltyn },
  { name: 'Doodle Arkey Plays', subs: '120K', avatar: AV.doodle },
];

export const TESTIMONIALS: TestimonialItem[] = [
  { name: 'RageElixir', quote: 'Bro genuinely cooked with this edit.', subs: '7.64M', avatar: AV.rageelixir, accent: '#feab3f' },
  { name: 'Mia', quote: 'Honestly one of the best editors I’ve worked with.', subs: '769K', avatar: AV.mia, accent: '#dd5d17' },
  { name: 'SharkTactics', quote: 'Yo this looks so good bro, you actually cooked with this one.', subs: '362K', avatar: AV.sharktactics, accent: '#5288b9' },
  { name: 'Doodle Arkey Plays', quote: 'You did an insane job on this. Everything looks so clean.', subs: '120K', avatar: AV.doodle, accent: '#fad70a' },
];

export const FOOTER_CONTENT = {
  heading: {
    line1: "Let's make",
    line2: 'it work.',
  },
};
