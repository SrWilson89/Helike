import { TerrainType } from '../game/config';
import llanuraImg from '../assets/terrain/llanura.png';
import colinaImg from '../assets/terrain/colina.png';
import bosqueImg from '../assets/terrain/bosque.png';
import rioImg from '../assets/terrain/rio.png';
import vadoImg from '../assets/terrain/vado.png';
import pobladoImg from '../assets/terrain/poblado.png';

export const TERRAIN_SPRITES: Record<TerrainType, string> = {
  llanura: llanuraImg,
  colina: colinaImg,
  bosque: bosqueImg,
  rio: rioImg,
  vado: vadoImg,
  poblado: pobladoImg,
};
