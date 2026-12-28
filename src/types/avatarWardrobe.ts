import { AvatarItem } from '../types';

export interface AvatarWardrobeProps {
  avatarItems: AvatarItem[];
  onToggleEquip: (item: AvatarItem) => void;
  className?: string;
}
