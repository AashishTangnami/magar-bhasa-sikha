import { AvatarItem } from '../types';

export type AvatarCategoryFilter = 'all' | 'jewelry' | 'clothing' | 'headwear';

export interface AvatarWardrobeProps {
  avatarItems: AvatarItem[];
  onToggleEquip: (item: AvatarItem) => void;
  className?: string;
}

export interface AvatarCategoryFilterItem {
  id: AvatarCategoryFilter;
  label: string;
}
