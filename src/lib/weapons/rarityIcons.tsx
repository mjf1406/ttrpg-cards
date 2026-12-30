import {
  CircleIcon,
  HexagonIcon,
  PentagonIcon,
  SquareIcon,
  StarIcon,
  TriangleIcon,
  type LucideIcon,
} from "lucide-react";

import type { WeaponRarity } from "@/lib/weapons/types";

export const RARITY_LUCIDE_ICONS: Record<WeaponRarity, LucideIcon> = {
  Common: CircleIcon,
  Uncommon: TriangleIcon,
  Rare: SquareIcon,
  "Very Rare": PentagonIcon,
  Legendary: HexagonIcon,
  Artifact: StarIcon,
};
