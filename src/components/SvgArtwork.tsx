import React, { useState } from 'react';
import { FactionId, TERRAIN_RULES, TerrainType, UNIT_DEFS, UnitId } from '../game/config';
import { PortraitId } from '../game/dialogues';
import { TERRAIN_SPRITES } from './terrainSprites';
import { UNIT_SPRITES } from './unitSprites';

// Emblemática rosa de los vientos en línea SVG para el título y mapa
export const CompassRoseSvg: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <circle cx="50" cy="50" r="46" fill="none" stroke="#8d642a" strokeWidth="1.5" strokeDasharray="3 3" />
    <circle cx="50" cy="50" r="38" fill="none" stroke="#5f4b37" strokeWidth="1" />
    {/* Puntas diagonales */}
    <polygon points="50,50 74,26 56,50" fill="#b99d6e" stroke="#2c2015" strokeWidth="0.9" />
    <polygon points="50,50 74,26 50,44" fill="#6b4e29" stroke="#2c2015" strokeWidth="0.9" />
    <polygon points="50,50 26,74 44,50" fill="#b99d6e" stroke="#2c2015" strokeWidth="0.9" />
    <polygon points="50,50 26,74 50,56" fill="#6b4e29" stroke="#2c2015" strokeWidth="0.9" />
    <polygon points="50,50 26,26 50,44" fill="#b99d6e" stroke="#2c2015" strokeWidth="0.9" />
    <polygon points="50,50 26,26 44,50" fill="#6b4e29" stroke="#2c2015" strokeWidth="0.9" />
    <polygon points="50,50 74,74 50,56" fill="#b99d6e" stroke="#2c2015" strokeWidth="0.9" />
    <polygon points="50,50 74,74 56,50" fill="#6b4e29" stroke="#2c2015" strokeWidth="0.9" />
    {/* Puntas cardinales */}
    <polygon points="50,6 57,50 50,44" fill="#c9972c" stroke="#2c2015" strokeWidth="1.1" />
    <polygon points="50,6 43,50 50,44" fill="#8f2424" stroke="#2c2015" strokeWidth="1.1" />
    <polygon points="50,94 57,50 50,56" fill="#8d642a" stroke="#2c2015" strokeWidth="1.1" />
    <polygon points="50,94 43,50 50,56" fill="#e5d3b0" stroke="#2c2015" strokeWidth="1.1" />
    <polygon points="94,50 50,43 56,50" fill="#c9972c" stroke="#2c2015" strokeWidth="1.1" />
    <polygon points="94,50 50,57 56,50" fill="#6b4e29" stroke="#2c2015" strokeWidth="1.1" />
    <polygon points="6,50 50,43 44,50" fill="#e5d3b0" stroke="#2c2015" strokeWidth="1.1" />
    <polygon points="6,50 50,57 44,50" fill="#8d642a" stroke="#2c2015" strokeWidth="1.1" />
    <circle cx="50" cy="50" r="5" fill="#c9972c" stroke="#2c2015" strokeWidth="1.2" />
  </svg>
);

// Miniaturas pixeladas de las 16 unidades históricas (con respaldo SVG si falla la imagen)
export const UnitIconSvg: React.FC<{
  defId: UnitId;
  faction: FactionId;
  className?: string;
  flipX?: boolean;
}> = ({ defId, faction, className = 'w-8 h-8', flipX = false }) => {
  const [failedDefId, setFailedDefId] = useState<UnitId | null>(null);
  const spriteSrc = UNIT_SPRITES[defId];

  if (spriteSrc && failedDefId !== defId) {
    return (
      <img
        src={spriteSrc}
        alt={UNIT_DEFS[defId].shortName}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setFailedDefId(defId)}
        className={`${className} pixel-art object-contain select-none pointer-events-none ${flipX ? '-scale-x-100' : ''}`}
      />
    );
  }

  return <UnitFallbackSvg defId={defId} faction={faction} className={className} />;
};

// Iconos SVG diferenciados de respaldo para las 16 unidades históricas
const UnitFallbackSvg: React.FC<{
  defId: UnitId;
  faction: FactionId;
  className?: string;
}> = ({ defId, faction, className = 'w-8 h-8' }) => {
  const main = faction === 'cartago' ? '#622052' : '#8f2424';
  const accent = faction === 'cartago' ? '#c9972c' : '#d49a38';
  const trim = '#f6ecd4';
  const ink = '#24180f';

  switch (defId) {
    case 'inf_libio':
      // Escudo ovalado púnico + casco cónico + lanza
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <line x1="30" y1="5" x2="26" y2="35" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="30,3 27.5,9 32.5,9" fill={trim} stroke={ink} strokeWidth="1" />
          <ellipse cx="18" cy="23" rx="9" ry="12" fill={main} stroke={accent} strokeWidth="2" />
          <line x1="18" y1="12" x2="18" y2="34" stroke={accent} strokeWidth="1.4" />
          <circle cx="18" cy="23" r="3" fill={accent} stroke={ink} strokeWidth="1" />
          <path d="M13 11 C13 6, 23 6, 23 11 Z" fill={accent} stroke={ink} strokeWidth="1.2" />
          <path d="M18 4 L18 7" stroke={main} strokeWidth="2.4" />
        </svg>
      );
    case 'inf_ibera':
      // Espada corta + escudo redondo mercenario
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M27 7 L31 11 L19 25 L16 22 Z" fill={trim} stroke={ink} strokeWidth="1.3" />
          <line x1="14" y1="20" x2="20" y2="26" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="17" cy="24" r="9.5" fill={main} stroke={accent} strokeWidth="1.9" />
          <circle cx="17" cy="24" r="3.2" fill={accent} stroke={ink} strokeWidth="1" />
          <path d="M12 11 C14 7, 20 7, 22 11" fill="none" stroke={ink} strokeWidth="2" />
        </svg>
      );
    case 'honderos_bal':
      // Honda girando y bolsa de proyectiles de plomo
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M8 28 Q12 12 28 11" fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" />
          <path d="M11 31 Q22 21 30 14" fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="30" cy="11" r="4.2" fill={main} stroke={accent} strokeWidth="1.4" />
          <circle cx="16" cy="29" r="6" fill={main} stroke={ink} strokeWidth="1.3" />
          <circle cx="29" cy="24" r="2.1" fill={trim} stroke={ink} strokeWidth="1" />
          <circle cx="33" cy="20" r="1.8" fill={trim} stroke={ink} strokeWidth="1" />
          <circle cx="24" cy="28" r="1.9" fill={accent} stroke={ink} strokeWidth="0.9" />
        </svg>
      );
    case 'lanceros_car':
      // Tres picas largas en muro cerrado
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <line x1="10" y1="35" x2="18" y2="6" stroke={ink} strokeWidth="2.1" />
          <line x1="19" y1="36" x2="25" y2="5" stroke={ink} strokeWidth="2.1" />
          <line x1="27" y1="36" x2="32" y2="8" stroke={ink} strokeWidth="2.1" />
          <polygon points="18,4 15.5,10 20.5,10" fill={trim} stroke={ink} strokeWidth="0.9" />
          <polygon points="25,3 22.5,9 27.5,9" fill={trim} stroke={ink} strokeWidth="0.9" />
          <polygon points="32,6 29.5,12 34.5,12" fill={trim} stroke={ink} strokeWidth="0.9" />
          <rect x="8" y="21" width="22" height="12" rx="4" fill={main} stroke={accent} strokeWidth="1.8" />
          <line x1="19" y1="21" x2="19" y2="33" stroke={accent} strokeWidth="1.3" />
        </svg>
      );
    case 'cab_numida':
      // Silueta ágil de jinete + jabalina volando
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <line x1="8" y1="13" x2="34" y2="9" stroke={accent} strokeWidth="2" />
          <polygon points="36,9 30,6.5 30.8,11.8" fill={trim} stroke={ink} strokeWidth="0.9" />
          <path d="M9 28 L13 21 L22 19 L28 14 L32 17 L27 22 L28 32 L24 32 L22 25 L16 26 L13 32 L9 32 Z" fill={main} stroke={ink} strokeWidth="1.3" />
          <circle cx="19" cy="14" r="3.4" fill={accent} stroke={ink} strokeWidth="1" />
          <path d="M6 25 Q10 23 11 26" fill="none" stroke={accent} strokeWidth="1.8" />
        </svg>
      );
    case 'cab_pesada':
      // Yelmo equino acorazado + lanza de carga
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <line x1="5" y1="17" x2="36" y2="11" stroke={ink} strokeWidth="2.6" />
          <polygon points="38,10.5 31,8 32,14" fill={trim} stroke={ink} strokeWidth="1" />
          <path d="M8 31 L10 22 L19 19 L26 12 L33 17 L29 24 L30 33 L25 33 L23 26 L16 27 L14 33 L9 33 Z" fill={main} stroke={accent} strokeWidth="1.8" />
          <path d="M16 14 C16 9, 23 9, 24 14 Z" fill={accent} stroke={ink} strokeWidth="1.1" />
          <polygon points="12,18 22,18 19,26 13,25" fill={accent} stroke={ink} strokeWidth="1" />
        </svg>
      );
    case 'elefante':
      // Elefante de guerra con torreón dorsal y colmillos
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          {/* Torreón */}
          <rect x="12" y="6" width="13" height="9" rx="1.5" fill={accent} stroke={ink} strokeWidth="1.3" />
          <line x1="15" y1="6" x2="15" y2="15" stroke={main} strokeWidth="1.5" />
          <line x1="22" y1="6" x2="22" y2="15" stroke={main} strokeWidth="1.5" />
          {/* Cuerpo */}
          <path d="M7 22 C7 15, 25 14, 30 20 C33 22, 35 28, 32 32 C30 30, 30 27, 29 25 L26 26 L26 34 L21 34 L21 28 L15 28 L15 34 L10 34 L10 26 Z" fill="#5e544b" stroke={ink} strokeWidth="1.4" />
          {/* Manta púrpura */}
          <rect x="11" y="15" width="15" height="9" rx="2" fill={main} stroke={accent} strokeWidth="1.2" />
          {/* Oreja */}
          <ellipse cx="25" cy="21" rx="3.4" ry="4.5" fill="#70655b" stroke={ink} strokeWidth="1" />
          {/* Colmillo */}
          <path d="M29 26 Q35 27 36 22" fill="none" stroke={trim} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="28.5" cy="19.5" r="1" fill="#111" />
        </svg>
      );
    case 'amilcar':
      // Estandarte real púrpura y corona/cresta dorada
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="17" fill={main} stroke={accent} strokeWidth="2.2" />
          <path d="M12 29 L12 13 L20 17 L28 13 L28 29 Z" fill={accent} stroke={ink} strokeWidth="1.2" />
          <path d="M13 13 C13 8, 27 8, 27 13" fill="none" stroke={trim} strokeWidth="2" />
          <polygon points="20,6 22.5,11 27,11 23.5,14 25,18.5 20,16 15,18.5 16.5,14 13,11 17.5,11" fill={trim} stroke={ink} strokeWidth="0.9" />
          <circle cx="20" cy="23" r="3" fill={main} stroke={trim} strokeWidth="1.1" />
        </svg>
      );
    case 'falcata':
      // Hoja curva característica de la falcata íbera
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M10 31 L16 25 C22 17, 25 10, 32 7 C33 13, 29 22, 20 28 L14 34 Z" fill={trim} stroke={ink} strokeWidth="1.4" />
          <path d="M10 31 L15 26" stroke={main} strokeWidth="2.5" />
          <path d="M8 29 C7 32, 10 35, 13 34" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="27" r="7.5" fill={main} stroke={accent} strokeWidth="1.7" />
          <path d="M24 21 L24 33 M18 27 L30 27" stroke={accent} strokeWidth="1.1" />
        </svg>
      );
    case 'caetratos':
      // Caetra pequeña redonda + dos dardos ligeros
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <line x1="6" y1="33" x2="32" y2="7" stroke={ink} strokeWidth="1.8" />
          <line x1="12" y1="34" x2="35" y2="11" stroke={ink} strokeWidth="1.8" />
          <polygon points="34,5 29,8 32,11" fill={trim} stroke={ink} strokeWidth="0.8" />
          <circle cx="19" cy="21" r="8.5" fill={main} stroke={accent} strokeWidth="2" />
          <circle cx="19" cy="21" r="3" fill={accent} stroke={ink} strokeWidth="1" />
        </svg>
      );
    case 'escutarios':
      // Scutum largo curvo íbero con umbo metálico
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="10" y="6" width="20" height="28" rx="6" fill={main} stroke={accent} strokeWidth="2.2" />
          <line x1="20" y1="7" x2="20" y2="33" stroke={accent} strokeWidth="1.8" />
          <rect x="17" y="16" width="6" height="8" rx="2.5" fill={trim} stroke={ink} strokeWidth="1.2" />
          <path d="M12 12 Q20 15 28 12" fill="none" stroke={accent} strokeWidth="1.1" />
          <path d="M12 28 Q20 25 28 28" fill="none" stroke={accent} strokeWidth="1.1" />
        </svg>
      );
    case 'honderos_ib':
      // Jabalina en vuelo + arco de honda
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <line x1="7" y1="22" x2="33" y2="10" stroke={ink} strokeWidth="2.2" />
          <polygon points="35,9 29,8.5 31.5,13.5" fill={trim} stroke={ink} strokeWidth="0.9" />
          <path d="M9 32 Q18 22 28 26" fill="none" stroke={accent} strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="29" cy="27" r="3.6" fill={main} stroke={ink} strokeWidth="1.2" />
          <circle cx="13" cy="13" r="3.2" fill={main} stroke={accent} strokeWidth="1.2" />
        </svg>
      );
    case 'lanceros_ib':
      // Pica serrana + fondo de pico montañoso
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <polygon points="6,32 18,12 25,22 30,15 35,32" fill="#8b7355" stroke={ink} strokeWidth="1.2" opacity="0.65" />
          <line x1="12" y1="35" x2="26" y2="6" stroke={ink} strokeWidth="2.4" />
          <polygon points="27,4 22.5,10 27.5,11.5" fill={trim} stroke={ink} strokeWidth="1" />
          <ellipse cx="18" cy="26" rx="7" ry="6" fill={main} stroke={accent} strokeWidth="1.7" />
        </svg>
      );
    case 'cab_ibera':
      // Jinete íbero con falcata alzada
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M18 11 C22 6, 28 5, 31 6" fill="none" stroke={trim} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M8 29 L12 21 L22 19 L28 14 L33 17 L28 22 L29 33 L24 33 L23 26 L16 26 L13 33 L8 33 Z" fill={main} stroke={accent} strokeWidth="1.6" />
          <circle cx="19" cy="14" r="3.2" fill={accent} stroke={ink} strokeWidth="1" />
        </svg>
      );
    case 'carro_fuego':
      // Carro de bueyes envuelto en llamas vivas
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          {/* Llamas */}
          <path d="M9 21 C8 12, 13 10, 14 5 C17 9, 19 6, 21 3 C23 9, 28 10, 27 21 Z" fill="#e86f1c" stroke="#9e2a14" strokeWidth="1.2" />
          <path d="M13 21 C12 15, 16 14, 18 9 C21 13, 24 14, 23 21 Z" fill="#f7c948" />
          {/* Carro y leños */}
          <rect x="7" y="19" width="20" height="9" rx="1.5" fill="#6b3e1f" stroke={ink} strokeWidth="1.3" />
          <line x1="27" y1="23" x2="36" y2="23" stroke={ink} strokeWidth="2.4" />
          {/* Cuernos de buey */}
          <path d="M33 20 Q36 16 38 18" fill="none" stroke={trim} strokeWidth="2" />
          <path d="M33 26 Q36 30 38 28" fill="none" stroke={trim} strokeWidth="2" />
          {/* Ruedas */}
          <circle cx="12" cy="30" r="5" fill={accent} stroke={ink} strokeWidth="1.6" />
          <circle cx="23" cy="30" r="5" fill={accent} stroke={ink} strokeWidth="1.6" />
          <circle cx="12" cy="30" r="1.5" fill={ink} />
          <circle cx="23" cy="30" r="1.5" fill={ink} />
        </svg>
      );
    case 'orison':
      // Emblema real oretano con sol íbero y falcatas cruzadas
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="17" fill={main} stroke={accent} strokeWidth="2.2" />
          <circle cx="20" cy="20" r="9" fill={accent} stroke={ink} strokeWidth="1.2" />
          <line x1="11" y1="11" x2="29" y2="29" stroke={trim} strokeWidth="2.3" strokeLinecap="round" />
          <line x1="29" y1="11" x2="11" y2="29" stroke={trim} strokeWidth="2.3" strokeLinecap="round" />
          <circle cx="20" cy="20" r="4.5" fill={main} stroke={trim} strokeWidth="1.2" />
        </svg>
      );
  }
};

// Miniatura pixel art de cada tipo de casilla del tablero 12×8 (con respaldo SVG si falla la imagen)
export const TerrainDecorSvg: React.FC<{
  terrain: TerrainType;
  flipX?: boolean;
  flipY?: boolean;
  className?: string;
}> = ({ terrain, flipX = false, flipY = false, className = 'w-full h-full' }) => {
  const [failedTerrain, setFailedTerrain] = useState<TerrainType | null>(null);
  const spriteSrc = TERRAIN_SPRITES[terrain];

  if (spriteSrc && failedTerrain !== terrain) {
    const toneClass =
      terrain === 'llanura'
        ? 'brightness-[1.04] saturate-[0.88]'
        : terrain === 'bosque'
        ? 'brightness-[0.98]'
        : '';

    return (
      <img
        src={spriteSrc}
        alt={TERRAIN_RULES[terrain].label}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setFailedTerrain(terrain)}
        className={`${className} pixel-art object-cover select-none pointer-events-none block ${toneClass} ${
          flipX ? '-scale-x-100' : ''
        } ${flipY ? '-scale-y-100' : ''}`}
      />
    );
  }

  return <TerrainFallbackSvg terrain={terrain} />;
};

// Decoración SVG de respaldo para cada tipo de casilla del tablero 12×8
const TerrainFallbackSvg: React.FC<{ terrain: TerrainType }> = ({ terrain }) => {
  switch (terrain) {
    case 'colina':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full opacity-55 pointer-events-none" aria-hidden="true">
          <path d="M4 40 Q18 14 34 40 Z" fill="#a88c5d" />
          <path d="M18 40 Q31 18 46 40 Z" fill="#927547" />
          <path d="M10 34 Q18 22 26 34" fill="none" stroke="#6f5633" strokeWidth="1.2" />
        </svg>
      );
    case 'bosque':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full opacity-70 pointer-events-none" aria-hidden="true">
          <circle cx="15" cy="18" r="8" fill="#526b3d" />
          <circle cx="31" cy="21" r="7.5" fill="#465e33" />
          <circle cx="22" cy="28" r="7" fill="#607b47" />
          <rect x="14" y="25" width="2" height="7" fill="#5a3f28" />
          <rect x="30" y="27" width="2" height="7" fill="#5a3f28" />
        </svg>
      );
    case 'rio':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full opacity-85 pointer-events-none" aria-hidden="true">
          <path d="M0 14 Q12 10 24 14 T48 14" fill="none" stroke="#78b1cc" strokeWidth="2.2" />
          <path d="M0 26 Q12 22 24 26 T48 26" fill="none" stroke="#9acae0" strokeWidth="1.8" />
          <path d="M0 38 Q12 34 24 38 T48 38" fill="none" stroke="#69a2be" strokeWidth="2" />
        </svg>
      );
    case 'vado':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full opacity-80 pointer-events-none" aria-hidden="true">
          <path d="M0 10 Q12 7 24 10 T48 10" fill="none" stroke="#74a8c0" strokeWidth="1.6" />
          <path d="M0 38 Q12 35 24 38 T48 38" fill="none" stroke="#74a8c0" strokeWidth="1.6" />
          <rect x="6" y="16" width="11" height="6" rx="2" fill="#d8c39b" stroke="#7d6442" strokeWidth="1" />
          <rect x="20" y="22" width="11" height="6" rx="2" fill="#cdb58b" stroke="#7d6442" strokeWidth="1" />
          <rect x="33" y="16" width="10" height="6" rx="2" fill="#d8c39b" stroke="#7d6442" strokeWidth="1" />
          <rect x="11" y="27" width="10" height="5" rx="2" fill="#cdb58b" stroke="#7d6442" strokeWidth="1" />
        </svg>
      );
    case 'poblado':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full opacity-85 pointer-events-none" aria-hidden="true">
          <polygon points="8,24 18,14 28,24" fill="#a64b2a" stroke="#47281a" strokeWidth="1.2" />
          <rect x="10" y="24" width="16" height="12" fill="#e6d3b2" stroke="#47281a" strokeWidth="1.2" />
          <rect x="16" y="29" width="4" height="7" fill="#5e3e24" />
          <polygon points="24,27 32,19 40,27" fill="#8f3f22" stroke="#47281a" strokeWidth="1.1" />
          <rect x="26" y="27" width="12" height="9" fill="#dcc59e" stroke="#47281a" strokeWidth="1.1" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full opacity-25 pointer-events-none" aria-hidden="true">
          <path d="M9 17 L13 15 L15 18" fill="none" stroke="#8d7249" strokeWidth="1" />
          <path d="M31 33 L35 31 L37 34" fill="none" stroke="#8d7249" strokeWidth="1" />
        </svg>
      );
  }
};

// Retratos SVG artesanales para los diálogos históricos
export const PortraitSvg: React.FC<{ portrait: PortraitId; className?: string }> = ({
  portrait,
  className = 'w-20 h-20',
}) => {
  const isCarthage = portrait === 'amilcar' || portrait === 'asdrubal' || portrait === 'anibal';
  const bg = isCarthage ? '#481a3d' : '#691e1e';
  const cloak = isCarthage ? '#6c2459' : '#9b2c2c';
  const gold = isCarthage ? '#d1a239' : '#c88a2e';
  const skin = portrait === 'anibal' ? '#c89b72' : isCarthage ? '#bd8e65' : '#c9976e';
  const beard =
    portrait === 'anibal'
      ? null
      : portrait === 'amilcar'
      ? '#2b1d14'
      : portrait === 'orison'
      ? '#3d2516'
      : '#4b3121';

  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <rect width="80" height="80" rx="8" fill={bg} stroke={gold} strokeWidth="2.5" />
      <circle cx="40" cy="40" r="32" fill="none" stroke={gold} strokeWidth="0.7" opacity="0.35" />
      {/* Capa y coraza */}
      <path d="M12 78 C14 57, 26 52, 40 52 C54 52, 66 57, 68 78 Z" fill={cloak} stroke="#23140b" strokeWidth="1.5" />
      <path d="M26 56 L40 65 L54 56" fill="none" stroke={gold} strokeWidth="2.5" />
      {/* Cuello y cabeza */}
      <rect x="34" y="44" width="12" height="12" fill={skin} />
      <ellipse cx="40" cy="34" rx="13" ry="15" fill={skin} stroke="#3d271a" strokeWidth="1.2" />
      {/* Ojos y cejas */}
      <line x1="32" y1="30" x2="37" y2="31" stroke="#241810" strokeWidth="1.8" />
      <line x1="43" y1="31" x2="48" y2="30" stroke="#241810" strokeWidth="1.8" />
      <circle cx="35" cy="33.5" r="1.4" fill="#1d130d" />
      <circle cx="45" cy="33.5" r="1.4" fill="#1d130d" />
      <path d="M40 33 L39 39 L42 39" fill="none" stroke="#855b3f" strokeWidth="1.2" />
      {/* Barba */}
      {beard ? (
        <path d="M27 38 C28 49, 34 52, 40 52 C46 52, 52 49, 53 38 C49 42, 44 43, 40 43 C36 43, 31 42, 27 38 Z" fill={beard} />
      ) : (
        <path d="M36 42 Q40 44 44 42" fill="none" stroke="#7d4a35" strokeWidth="1.5" />
      )}
      {/* Casco o tocado según personaje */}
      {portrait === 'amilcar' && (
        <>
          <path d="M25 29 C25 14, 55 14, 55 29 Z" fill={gold} stroke="#2a190d" strokeWidth="1.4" />
          <path d="M37 15 C37 7, 43 7, 43 15" fill="#9e2a45" stroke="#2a190d" strokeWidth="1" />
        </>
      )}
      {portrait === 'asdrubal' && (
        <path d="M26 28 C26 16, 54 16, 54 28 L50 28 L47 22 L40 24 L33 22 L30 28 Z" fill="#b89858" stroke="#2a190d" strokeWidth="1.3" />
      )}
      {portrait === 'anibal' && (
        <path d="M27 29 C26 18, 54 18, 53 29 Q40 22 27 29 Z" fill="#2f1e14" />
      )}
      {portrait === 'orison' && (
        <>
          <path d="M26 28 C27 16, 53 16, 54 28 Z" fill="#8f5b28" stroke="#2a190d" strokeWidth="1.3" />
          <path d="M28 24 L20 14 L26 18 Z" fill="#efe2c4" stroke="#2a190d" strokeWidth="1" />
          <path d="M52 24 L60 14 L54 18 Z" fill="#efe2c4" stroke="#2a190d" strokeWidth="1" />
          <circle cx="40" cy="21" r="3" fill={gold} />
        </>
      )}
      {(portrait === 'jefe_oretano' || portrait === 'jefe_contestano') && (
        <>
          <path d="M26 29 C26 17, 54 17, 54 29 Q40 24 26 29 Z" fill="#3a2315" />
          <rect x="27" y="23" width="26" height="4" rx="1" fill={gold} stroke="#2a190d" strokeWidth="0.9" />
        </>
      )}
    </svg>
  );
};
