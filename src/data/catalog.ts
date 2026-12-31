export type FinishId = 'sage' | 'basalt' | 'glacier';
export type SizeLabel = '750 ml' | '950 ml' | '1.2 L';
export type EngravingFont = 'mono' | 'sans';
export type AccessoryId = 'carabiner' | 'boot' | 'straw-lid';
export type ReviewCategory = 'all' | 'trail' | 'commute' | 'alpine';

export interface SizeOption {
  size: SizeLabel;
  price: number;
  scale: number;
  weightG: number;
  heightMm: number;
  diameterMm: number;
  cupHolder: boolean;
  dailyFills: number;
  bestFor: string;
}

export interface AccessoryOption {
  id: AccessoryId;
  name: string;
  desc: string;
  price: number;
  tag: string;
}

export interface BagItem {
  id: string;
  kind: 'flask' | 'accessory';
  finish?: FinishId;
  size?: SizeLabel;
  engravingText?: string;
  engravingFont?: EngravingFont;
  accessoryId?: AccessoryId;
  name: string;
  meta: string;
  price: number;
  qty: number;
}

export interface ReviewItem {
  id: string;
  author: string;
  location: string;
  category: Exclude<ReviewCategory, 'all'>;
  rating: number;
  verifiedSize: SizeLabel;
  verifiedFinish: FinishId;
  date: string;
  quote: string;
}

export interface FaqItem {
  id: string;
  q: string;
  a: string;
}

export const FREE_SHIPPING_THRESHOLD = 75;
export const ENGRAVING_PRICE = 8;
export const ENGRAVING_MAX_LEN = 14;
export const ENGRAVING_PRESETS = ['SUMMIT', 'RAINIER', 'ALPINE 01'];

export const FINISH_META: Record<
  FinishId,
  { name: string; dot: string; etchColor: string; etchShadow: string }
> = {
  sage: {
    name: 'Alpine Sage',
    dot: '#48634B',
    etchColor: 'rgba(232, 238, 234, 0.88)',
    etchShadow: '0 1px 0 rgba(17, 22, 20, 0.55)',
  },
  basalt: {
    name: 'Basalt Black',
    dot: '#222624',
    etchColor: 'rgba(220, 226, 223, 0.86)',
    etchShadow: '0 1px 0 rgba(0, 0, 0, 0.75)',
  },
  glacier: {
    name: 'Glacier Silver',
    dot: '#B4BDB8',
    etchColor: 'rgba(28, 36, 33, 0.78)',
    etchShadow: '0 1px 0 rgba(255, 255, 255, 0.55)',
  },
};

export const SIZE_OPTIONS: SizeOption[] = [
  {
    size: '750 ml',
    price: 42,
    scale: 0.92,
    weightG: 440,
    heightMm: 238,
    diameterMm: 78,
    cupHolder: true,
    dailyFills: 3,
    bestFor: 'Daily commute & studio desk',
  },
  {
    size: '950 ml',
    price: 48,
    scale: 1.0,
    weightG: 520,
    heightMm: 262,
    diameterMm: 86,
    cupHolder: false,
    dailyFills: 2.5,
    bestFor: 'Day hikes & all-day carry',
  },
  {
    size: '1.2 L',
    price: 54,
    scale: 1.07,
    weightG: 610,
    heightMm: 286,
    diameterMm: 92,
    cupHolder: false,
    dailyFills: 2,
    bestFor: 'Ridge traverses & base camp',
  },
];

export const ACCESSORIES: AccessoryOption[] = [
  {
    id: 'carabiner',
    name: 'Alpine Carabiner Loop',
    desc: 'Anodized clip locks cleanly onto pack daisy chains.',
    price: 12,
    tag: 'Pack Ready',
  },
  {
    id: 'boot',
    name: 'Silicone Trail Boot',
    desc: 'Quiet, shock-absorbing base sleeve protects against rock.',
    price: 14,
    tag: 'Base Guard',
  },
  {
    id: 'straw-lid',
    name: 'Insulated Straw Lid',
    desc: 'Leakproof flip-up spout for one-handed hydration.',
    price: 16,
    tag: 'Wide Mouth',
  },
];

export const SHOWCASE_STAGES = [
  {
    src: 'https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-showcase-studio.webp',
    alt: 'Material Flask standing on honed dark basalt slate in an architectural studio',
    title: 'Alpine Sage Matte',
    sub: 'Powder-coated 18/8 stainless steel',
  },
  {
    src: 'https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-showcase-river.webp',
    alt: 'Material Flask on a sunlit cedar picnic table beside a clear mountain river',
    title: 'Made for the Outside',
    sub: 'Zero condensation from morning trails to sunny riverbanks',
  },
  {
    src: 'https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-showcase-trail.webp',
    alt: 'Material Flask resting on a sunlit granite boulder overlooking golden alpine meadows',
    title: 'Machined Steel Collar',
    sub: 'Leakproof chug lid built to take a knock',
  },
  {
    src: 'https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-showcase-lake.webp',
    alt: 'Material Flask on a stone lakeside dock at dusk overlooking calm alpine water',
    title: 'All-Day Carry',
    sub: 'Built to go from sunny ridge hikes to quiet evening camp',
  },
];

export const FIELD_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-1',
    author: 'Hannah Lindstrom',
    location: 'Chamonix, FR',
    category: 'alpine',
    rating: 5,
    verifiedSize: '950 ml',
    verifiedFinish: 'sage',
    date: 'Oct 2026',
    quote:
      'Packed hot tea at 5am before the Col du Brévent ascent. Six hours later in freezing wind it still steamed off the cap.',
  },
  {
    id: 'rev-2',
    author: 'Devon Patel',
    location: 'Seattle, WA',
    category: 'commute',
    rating: 5,
    verifiedSize: '750 ml',
    verifiedFinish: 'basalt',
    date: 'Nov 2026',
    quote:
      'The 750 ml drops straight into my car console and laptop sleeve. Zero condensation rings on my notebooks, ever.',
  },
  {
    id: 'rev-3',
    author: 'Tomasz Kowalski',
    location: 'Boulder, CO',
    category: 'trail',
    rating: 5,
    verifiedSize: '1.2 L',
    verifiedFinish: 'glacier',
    date: 'Sep 2026',
    quote:
      'Dropped it twice onto shale scree with the trail boot on. Barely a scuff, and ice cubes rattled inside the next morning.',
  },
  {
    id: 'rev-4',
    author: 'Maya Takahashi',
    location: 'Portland, OR',
    category: 'trail',
    rating: 5,
    verifiedSize: '950 ml',
    verifiedFinish: 'sage',
    date: 'Nov 2026',
    quote:
      'The matte powder coat grips effortlessly even with rain-soaked hands. Custom engraving looks crisp and milled right into steel.',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    q: 'Are lids interchangeable across all three capacities?',
    a: 'Yes. The 750 ml, 950 ml, and 1.2 L flasks share the exact same wide-mouth machined steel collar, so the included chug lid and optional straw lid fit every size.',
  },
  {
    id: 'faq-2',
    q: 'Is the powder coat dishwasher safe?',
    a: 'The chug cap, gaskets, and silicone boot are top-rack dishwasher safe. For the vacuum-insulated steel body, we recommend warm soapy hand washing to preserve the mineral powder-coat sheen for decades.',
  },
  {
    id: 'faq-3',
    q: 'How does the custom laser engraving hold up outdoors?',
    a: 'Our fiber laser removes the outer mineral coating cleanly to expose raw brushed 18/8 stainless steel beneath. It never peels, fades, or wears away on granite or pack straps.',
  },
  {
    id: 'faq-4',
    q: 'What does the lifetime replacement warranty cover?',
    a: 'If the vacuum seal ever fails, the lid leaks under normal use, or a structural weld breaks, we replace the flask free of charge — no receipt gymnastics required.',
  },
];

export const PROMO_CODES: Record<
  string,
  { label: string; type: 'percent' | 'fixed'; value: number; minSpend: number }
> = {
  ALPINE10: {
    label: '10% off your order',
    type: 'percent',
    value: 10,
    minSpend: 0,
  },
  TRAIL15: {
    label: '$15 off orders $60+',
    type: 'fixed',
    value: 15,
    minSpend: 60,
  },
};

export function makeFlaskItemId(
  finish: FinishId,
  size: SizeLabel,
  engravingText?: string,
  engravingFont?: EngravingFont
): string {
  const cleanEng = (engravingText ?? '').trim().toUpperCase();
  return `flask-${finish}-${size}-${cleanEng}-${cleanEng ? engravingFont ?? 'mono' : 'none'}`;
}
