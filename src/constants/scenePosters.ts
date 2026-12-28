import morning from '../assets/world/scene-morning.webp';
import maghe from '../assets/world/scene-maghe.webp';
import sorathi from '../assets/world/scene-sorathi.webp';
import bazaar from '../assets/world/scene-bazaar.webp';
import attire from '../assets/world/attire.webp';
import village from '../assets/world/village.webp';

/** Still pictures of the 3D scenes (rendered from src/world), for cards and thumbnails. */
export const SCENE_POSTERS: Readonly<Record<string, string>> = {
  'scene-morning': morning,
  'scene-maghe': maghe,
  'scene-sorathi': sorathi,
  'scene-bazaar': bazaar,
};

export const VILLAGE_POSTER: string = village;
export const ATTIRE_POSTER: string = attire;
