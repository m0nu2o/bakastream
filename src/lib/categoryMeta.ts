import {
  Clapperboard,
  Compass,
  Crown,
  Film,
  Flame,
  Globe,
  Heart,
  MonitorPlay,
  Moon,
  Palette,
  Radio,
  Sparkles,
  Sun,
  Swords,
  Tv,
  type LucideIcon,
} from 'lucide-react';

export interface CategoryVisual {
  icon: LucideIcon;
  tone: string;
  subtitle: string;
  group: 'cinema' | 'dramas' | 'animation';
}

export const CATEGORY_VISUALS: Record<string, CategoryVisual> = {
  bollywood: { icon: Film, tone: '#F01820', subtitle: 'Hindi Movies', group: 'cinema' },
  'south-indian': { icon: Sparkles, tone: '#FF6B2B', subtitle: 'Tamil & Telugu', group: 'cinema' },
  hollywood: { icon: Clapperboard, tone: '#38BDF8', subtitle: 'English Hits', group: 'cinema' },
  international: { icon: Globe, tone: '#34D399', subtitle: 'World Cinema', group: 'cinema' },
  'hindi-web-series': { icon: Tv, tone: '#F43F5E', subtitle: 'OTT Originals', group: 'cinema' },
  'hindi-serials': { icon: Radio, tone: '#F59E0B', subtitle: 'Indian TV', group: 'cinema' },
  kdrama: { icon: Heart, tone: '#EC4899', subtitle: 'Korean', group: 'dramas' },
  cdrama: { icon: Crown, tone: '#F5A623', subtitle: 'Chinese', group: 'dramas' },
  'turkish-dramas': { icon: Compass, tone: '#EF4444', subtitle: 'Dizi Series', group: 'dramas' },
  'thai-dramas': { icon: Sun, tone: '#A855F7', subtitle: 'Lakorn & BL', group: 'dramas' },
  'pakistani-dramas': { icon: Moon, tone: '#10B981', subtitle: 'Urdu TV', group: 'dramas' },
  'western-tv': { icon: MonitorPlay, tone: '#3B82F6', subtitle: 'US & UK Series', group: 'dramas' },
  anime: { icon: Swords, tone: '#F01820', subtitle: 'Japanese', group: 'animation' },
  donghua: { icon: Flame, tone: '#F97316', subtitle: 'Chinese 3D', group: 'animation' },
  cartoons: { icon: Palette, tone: '#06B6D4', subtitle: 'Family Animated', group: 'animation' },
};

export const CATEGORY_GROUPS: Array<{
  key: 'cinema' | 'dramas' | 'animation';
  label: string;
  ids: string[];
}> = [
  {
    key: 'cinema',
    label: 'Cinema & Indian TV',
    ids: ['bollywood', 'south-indian', 'hollywood', 'international', 'hindi-web-series', 'hindi-serials'],
  },
  {
    key: 'dramas',
    label: 'Dramas & Series',
    ids: ['kdrama', 'cdrama', 'turkish-dramas', 'thai-dramas', 'pakistani-dramas', 'western-tv'],
  },
  {
    key: 'animation',
    label: 'Animation',
    ids: ['anime', 'donghua', 'cartoons'],
  },
];
