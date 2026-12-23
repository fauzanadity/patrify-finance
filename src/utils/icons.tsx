import {
  Briefcase,
  Car,
  Coffee,
  CreditCard,
  Gift,
  GraduationCap,
  Heart,
  Home,
  Laptop,
  PiggyBank,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Wallet,
  Wifi,
  type LucideIcon,
} from 'lucide-react';
import { IconKey } from '../types/finance';

export const ICON_REGISTRY: Record<IconKey, { label: string; Icon: LucideIcon }> = {
  wallet: { label: 'Dompet', Icon: Wallet },
  'credit-card': { label: 'Kartu', Icon: CreditCard },
  shield: { label: 'Cadangan', Icon: ShieldCheck },
  laptop: { label: 'Laptop', Icon: Laptop },
  smartphone: { label: 'Ponsel', Icon: Smartphone },
  car: { label: 'Parkir', Icon: Car },
  'piggy-bank': { label: 'Tabungan', Icon: PiggyBank },
  coffee: { label: 'Kopi', Icon: Coffee },
  sparkles: { label: 'AI', Icon: Sparkles },
  briefcase: { label: 'Kerja', Icon: Briefcase },
  gift: { label: 'Hadiah', Icon: Gift },
  heart: { label: 'Kesehatan', Icon: Heart },
  'graduation-cap': { label: 'Kuliah', Icon: GraduationCap },
  'shopping-bag': { label: 'Belanja', Icon: ShoppingBag },
  wifi: { label: 'Internet', Icon: Wifi },
  home: { label: 'Kost', Icon: Home },
};

export const ICON_KEYS = Object.keys(ICON_REGISTRY) as IconKey[];

export function DynamicIcon({
  name,
  className = 'w-5 h-5',
  style,
}: {
  name: IconKey;
  className?: string;
  style?: React.CSSProperties;
}) {
  const entry = ICON_REGISTRY[name] ?? ICON_REGISTRY.wallet;
  const IconComp = entry.Icon;
  return <IconComp className={className} style={style} aria-hidden="true" />;
}
