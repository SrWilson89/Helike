// =============================================================================
// Crónica histórica didáctica de la Campaña de Helike (237–228 a. C.)
// Se desbloquea progresivamente al completar fases y niveles.
// =============================================================================

import { FactionId } from './config';
import { FactionSave } from './types';

export interface HistoryChronicleEntry {
  level: number;
  year: string;
  title: string;
  region: string;
  summaryCartago: string;
  summaryIbero: string;
  phaseNotes: [string, string, string];
  teachingPoint: string;
}

export const HISTORY_CHRONICLE: HistoryChronicleEntry[] = [
  {
    level: 1,
    year: '237 a. C.',
    title: 'Desembarco en Gadir',
    region: 'Bahía de Gadir',
    summaryCartago:
      'Tras perder Sicilia en la Primera Guerra Púnica, Amílcar Barca desembarca en la colonia fenicia de Gadir para reconstruir el poder y la hacienda de Cartago aprovechando las riquezas de Iberia.',
    summaryIbero:
      'Naves púnicas arriban a la vieja ciudad fenicia de Gadir. Los pueblos turdetanos observan con recelo el inicio de una expansión militar que pronto alcanzará el interior del valle.',
    phaseNotes: [
      'Escaramuza: Las vanguardias tantean el terreno costero y aseguran los puntos de desembarco.',
      'Posición: Controlar el paso del salar permite sostener las líneas de suministro desde los barcos.',
      'Batalla: El primer choque firme abre a Cartago la puerta hacia la campiña del Guadalquivir.',
    ],
    teachingPoint:
      'Gadir (actual Cádiz) fue fundada por fenicios siglos antes; su alianza facilitó a Cartago una base naval segura en la península.',
  },
  {
    level: 2,
    year: '237 a. C.',
    title: 'Salinas de Tartessos',
    region: 'Bajo Guadalquivir',
    summaryCartago:
      'La sal era un recurso estratégico vital para conservar alimentos durante largas campañas. Amílcar asegura las marismas y salinas del estuario del Betis antes de internarse.',
    summaryIbero:
      'Los exploradores locales conocen cada sendero entre las salinas y los caños del río, intentando hostigar el avance púnico sin presentar batalla abierta.',
    phaseNotes: [
      'Escaramuza: Choque rápido entre exploradores en terreno abierto.',
      'Posición: La colina del viento ofrece ventaja defensiva y mayor alcance para proyectiles.',
      'Batalla: Asegurar las salinas garantiza recursos y rutas hacia el río interior.',
    ],
    teachingPoint:
      'En la Antigüedad, la sal equivalía a oro blanco: permitía alimentar ejércitos enteros y financiar tropas mercenarias.',
  },
  {
    level: 3,
    year: '236 a. C.',
    title: 'El vado del Betis',
    region: 'Río Betis',
    summaryCartago:
      'El río Betis (actual Guadalquivir) articulaba el comercio del sur peninsular. Cruzarlo por sus vados permitía conectar la costa con los fértiles llanos y las futuras minas.',
    summaryIbero:
      'Defender los vados era una táctica natural de los pueblos íberos: obligar al enemigo a detenerse en el agua anulaba el empuje de la caballería.',
    phaseNotes: [
      'Escaramuza: Patrullas fluviales disputan el acceso a las orillas.',
      'Posición: El vado de piedra es el único paso firme que no detiene la marcha.',
      'Batalla: Controlar ambas riberas decide quién domina el comercio del valle.',
    ],
    teachingPoint:
      'Los ríos frenan los ejércitos antiguos; por eso los vados y puentes solían ser escenario de combates decisivos.',
  },
  {
    level: 4,
    year: '236 a. C.',
    title: 'Torre de Turdetania',
    region: 'Campiña bética',
    summaryCartago:
      'Entre olivares y torres vigía, la caballería númida de Cartago demuestra su valor al hostigar y retirarse con velocidad. Según las fuentes, un joven Aníbal acompaña ya a su padre.',
    summaryIbero:
      'Los turdetanos eran herederos de una cultura urbana y letrada. Ante la superioridad mercenaria, recurren a las torres de vigilancia y a los bosques de olivos para frenar a los jinetes.',
    phaseNotes: [
      'Escaramuza: Hostigamiento entre los primeros olivares de la campiña.',
      'Posición: Dominar la torre vigía permite vigilar todo el movimiento del llano.',
      'Batalla: El bosque protege frente a proyectiles y ralentiza a la caballería.',
    ],
    teachingPoint:
      'Aníbal Barca llegó a Iberia con unos nueve años, donde creció aprendiendo táctica junto a su padre Amílcar.',
  },
  {
    level: 5,
    year: '235 a. C.',
    title: 'Pacto de los régulos',
    region: 'Carmo',
    summaryCartago:
      'Amílcar combinó la fuerza militar con la diplomacia, logrando la alianza de numerosos régulos (jefes locales) del valle del Guadalquivir y reclutando soldados íberos para su ejército.',
    summaryIbero:
      'Divididos en ciudades y clanes independientes, los régulos turdetanos debaten entre resistir o pactar con Cartago para preservar sus tierras.',
    phaseNotes: [
      'Escaramuza: Duelo inicial de vanguardias frente a los campos de Carmo.',
      'Posición: El poblado fortificado ofrece cobertura y moral al defensor.',
      'Batalla: El desenlace sella el dominio del valle inferior del Betis.',
    ],
    teachingPoint:
      'Iberia no era un único reino unido, sino un mosaico de pueblos (turdetanos, oretanos, bastetanos, contestanos) con intereses distintos.',
  },
  {
    level: 6,
    year: '235 a. C.',
    title: 'Camino de las minas',
    region: 'Sierra Morena',
    summaryCartago:
      'El verdadero objetivo económico de los Barca eran los yacimientos de plata y cobre de Sierra Morena, indispensables para pagar la indemnización exigida por Roma tras Sicilia.',
    summaryIbero:
      'Las sierras escarpadas favorecen la emboscada y la defensa con lanceros de montaña que conocen cada desfiladero.',
    phaseNotes: [
      'Escaramuza: Centinelas serranos intentan retrasar el ascenso.',
      'Posición: El alto del cobre domina las sendas de las caravanas mineras.',
      'Batalla: Cruzar el desfiladero abre el acceso al corazón metalífero.',
    ],
    teachingPoint:
      'Cartago pagó a Roma una cuantiosa multa tras la Primera Guerra Púnica; la plata ibérica permitió financiar su recuperación.',
  },
  {
    level: 7,
    year: '234 a. C.',
    title: 'Vetas de Cástulo',
    region: 'Cástulo',
    summaryCartago:
      'Cástulo era uno de los centros mineros y políticos más importantes de Oretania. Controlar sus fundiciones transformó el ejército púnico en una máquina bien financiada.',
    summaryIbero:
      'Perder el control de Cástulo supone entregar a Cartago una fuente constante de metal, armas y moneda para seguir avanzando hacia el este.',
    phaseNotes: [
      'Escaramuza: Rastreos y choques entre los olivares próximos a la ciudad.',
      'Posición: La fundición antigua concentra el valor estratégico de la zona.',
      'Batalla: El dominio de Cástulo marca el salto de Cartago hacia Oretania.',
    ],
    teachingPoint:
      'Años después, el propio Aníbal consolidaría la alianza con Cástulo casándose con una princesa oretana llamada Himilce.',
  },
  {
    level: 8,
    year: '234 a. C.',
    title: 'Paso de los buitres',
    region: 'Sierra Oretana',
    summaryCartago:
      'En los pasos elevados, las tropas ligeras con jabalinas castigan a las formaciones pesadas. Solo manteniendo la cohesión y la moral logra avanzar la línea libio-fenicia.',
    summaryIbero:
      'Los jabalineros de la sierra atacan y retroceden usando la altura, demostrando la agilidad característica de la guerra íbera.',
    phaseNotes: [
      'Escaramuza: Proyectiles desde los riscos ponen a prueba la disciplina.',
      'Posición: El collado estrecho impide desplegar flancos amplios.',
      'Batalla: Superar la garganta acerca a los ejércitos al altiplano.',
    ],
    teachingPoint:
      'La moral militar era tan importante como el armamento: una tropa flanqueada o aislada solía huir antes de ser exterminada.',
  },
  {
    level: 9,
    year: '233 a. C.',
    title: 'El puente quemado',
    region: 'Río Guadarmena',
    summaryCartago:
      'Los defensores comienzan a utilizar el fuego como arma táctica, destruyendo pasos y asustando a las caballerías y elefantes que avanzan por la sierra.',
    summaryIbero:
      'El ingenio íbero convierte el terreno y el fuego en aliados capaces de igualar el poderío de bestias acorazadas y caballería pesada.',
    phaseNotes: [
      'Escaramuza: Combate rápido junto a las cenizas del puente destruido.',
      'Posición: El vado del fresno permite el único cruce practicable.',
      'Batalla: El cruce al amanecer anticipa el papel del fuego en Helike.',
    ],
    teachingPoint:
      'Los elefantes de guerra imponían terror, pero también eran vulnerables al fuego y al ruido repentino, que podían hacerlos entrar en pánico.',
  },
  {
    level: 10,
    year: '233 a. C.',
    title: 'Fortín de Oretania',
    region: 'Altiplano oretano',
    summaryCartago:
      'Tras consolidar los pasos de la sierra, Cartago avista el corredor hacia el Mediterráneo levantino. Sin embargo, surge el rumor de un líder oretano decidido a unir a las tribus: Orisón.',
    summaryIbero:
      'Las derrotas aisladas empujan a los jefes oretanos a pensar en la unión bajo un mismo rey. Orisón comienza a ganar prestigio entre los pueblos vecinos.',
    phaseNotes: [
      'Escaramuza: Avance en cuesta bajo cobertura de escudos largos.',
      'Posición: La muralla del fortín protege la plaza estratégica del altiplano.',
      'Batalla: Termina la campaña de la sierra y nace la idea de la coalición.',
    ],
    teachingPoint:
      'Los pueblos íberos fortificaban sus asentamientos (oppida) en alturas para vigilar el territorio y resistir ataques sorpresa.',
  },
  {
    level: 11,
    year: '232 a. C.',
    title: 'Costa de los contestanos',
    region: 'Litoral levantino',
    summaryCartago:
      'Amílcar alcanza la costa oriental para asegurar puertos frente al Mediterráneo y mantener una comunicación marítima directa con la metrópoli africana.',
    summaryIbero:
      'La llegada púnica al Levante alerta a los pueblos contestanos, que comprenden que la campaña no se detendrá en las minas de la sierra.',
    phaseNotes: [
      'Escaramuza: Choque veloz en los accesos al litoral.',
      'Posición: El cerro de la bahía domina las rutas costeras.',
      'Batalla: La llanura seca permite un despliegue clásico de alas.',
    ],
    teachingPoint:
      'Controlar el litoral levantino permitía a Cartago mover tropas y plata por mar mucho más rápido que por tierra.',
  },
  {
    level: 12,
    year: '231 a. C.',
    title: 'Cimientos de Akra Leuké',
    region: 'Promontorio blanco',
    summaryCartago:
      'Amílcar funda Akra Leuké (identificada por muchos historiadores con la actual Alicante), primera gran ciudad-base púnica del levante ibérico.',
    summaryIbero:
      'Una ciudad fortificada extranjera en la costa simboliza una presencia permanente, no una simple incursión de saqueo.',
    phaseNotes: [
      'Escaramuza: Golpes de mano contra las obras y almacenes.',
      'Posición: La colina blanca ofrece defensa natural sobre la bahía.',
      'Batalla: La base queda asegurada como centro de operaciones hacia el sur.',
    ],
    teachingPoint:
      'Akra Leuké significa «Promontorio Blanco» en griego, nombre transmitido por autores clásicos como Diodoro Sículo.',
  },
  {
    level: 13,
    year: '231 a. C.',
    title: 'Emisarios del norte',
    region: 'Valle del Vinalopó',
    summaryCartago:
      'Mientras consolida Akra Leuké, Amílcar vigila los valles interiores donde emisarios de distintos pueblos se reúnen para coordinar una respuesta conjunta.',
    summaryIbero:
      'Mensajeros oretanos, bastetanos y contestanos cruzan pinares y encrucijadas para pactar una alianza defensiva frente al avance púnico.',
    phaseNotes: [
      'Escaramuza: Emboscada rápida entre los pinares del valle.',
      'Posición: La encrucijada controla las rutas entre la costa y la meseta.',
      'Batalla: El encuentro de clanes multiplica la resistencia indígena.',
    ],
    teachingPoint:
      'Incluso Roma envió embajadores alrededor del 231 a. C. para vigilar hasta dónde llegaban las conquistas de Amílcar en Iberia.',
  },
  {
    level: 14,
    year: '230 a. C.',
    title: 'Senda del esparto',
    region: 'Interior bastetano',
    summaryCartago:
      'En las tierras secas del interior, el dominio del agua y de la movilidad marca la diferencia. La caballería pesada y númida se convierten en herramientas decisivas.',
    summaryIbero:
      'La guerra de desgaste castiga las columnas de abastecimiento púnicas lejos de sus puertos en las estepas bastetanas.',
    phaseNotes: [
      'Escaramuza: Duelo de caballería ligera en terreno despejado.',
      'Posición: El pozo de la estepa es vital para sostener la marcha.',
      'Batalla: El borde del olivar sirve de apoyo a la infantería.',
    ],
    teachingPoint:
      'La logística —agua, comida y forraje— determina qué ejército puede permanecer más tiempo en campaña.',
  },
  {
    level: 15,
    year: '230 a. C.',
    title: 'La liga de Orisón',
    region: 'Santuario del monte',
    summaryCartago:
      'La amenaza de una coalición organizada ya es real: Orisón agrupa fuerzas considerables bajo un mando único, cambiando por completo la escala de la guerra.',
    summaryIbero:
      'Los pueblos aliados prestan juramento bajo la dirección de Orisón. Por primera vez, sus fuerzas actúan coordinadas para detener a Cartago.',
    phaseNotes: [
      'Escaramuza: Lanceros juramentados defienden las sendas sagradas.',
      'Posición: El altar de piedra se convierte en símbolo de unión.',
      'Batalla: Se consagra la gran alianza íbera frente a los Barca.',
    ],
    teachingPoint:
      'Unir tropas con idiomas y armas distintas exigía un liderazgo respetado; Orisón logró reunir una gran coalición oretana.',
  },
  {
    level: 16,
    year: '229 a. C.',
    title: 'Aproximación a Helike',
    region: 'Campo de Elche',
    summaryCartago:
      'Amílcar marcha sobre Helike (cercana a la actual Elche), plaza estratégica cuyo control sellaría el dominio púnico sobre todo el sureste peninsular.',
    summaryIbero:
      'La ciudad de Helike recibe refuerzos de la coalición. Los almendros y lomas del entorno se preparan para una defensa tenaz.',
    phaseNotes: [
      'Escaramuza: Primer choque entre las vanguardias de ambos ejércitos.',
      'Posición: La loma de los almendros ofrece vista despejada del llano.',
      'Batalla: El llano previo prepara el despliegue de asedio.',
    ],
    teachingPoint:
      'Helike (también llamada Ilici en época romana) era un importante oppidum íbero famoso por su escultura y comercio.',
  },
  {
    level: 17,
    year: '229 a. C.',
    title: 'Líneas de asedio',
    region: 'Arrabal oeste',
    summaryCartago:
      'Cartago establece trincheras y líneas de bloqueo alrededor de Helike, confiando en rendir la plaza antes de que llegue el ejército de socorro de Orisón.',
    summaryIbero:
      'Las salidas nocturnas y la defensa de los baluartes de madera buscan agotar a los sitiadores mientras se reúne la coalición.',
    phaseNotes: [
      'Escaramuza: Salida rápida para perturbar los trabajos de asedio.',
      'Posición: El baluarte de madera protege el acceso al arrabal.',
      'Batalla: La presión sobre Helike acelera la respuesta de Orisón.',
    ],
    teachingPoint:
      'Los asedios antiguos solían decidirse más por hambre, moral o ejércitos de auxilio que por un asalto frontal inmediato.',
  },
  {
    level: 18,
    year: '229 a. C.',
    title: 'Los vados del Vinalopó',
    region: 'Ribera de Helike',
    summaryCartago:
      'Orisón se acerca para liberar Helike. Los vados del Vinalopó se convierten en la llave que separa el campamento púnico del ejército de socorro.',
    summaryIbero:
      'Aprovechando la oscuridad y las orillas del río, la coalición prepara un plan audaz con carros cargados de tea y brea.',
    phaseNotes: [
      'Escaramuza: Fuego y flechas cruzan de una orilla a otra.',
      'Posición: El vado principal concentra la presión de ambos bandos.',
      'Batalla: El control de la ribera anuncia la víspera del desenlace.',
    ],
    teachingPoint:
      'El engaño y la sorpresa han decidido numerosas batallas antiguas: hacer creer al rival que eres aliado o más débil de lo que eres.',
  },
  {
    level: 19,
    year: '228 a. C.',
    title: 'El bosque de teas',
    region: 'Colinas de Helike',
    summaryCartago:
      'Las crónicas relatan que Orisón avanzó con un ejército numeroso precedido de carros de bueyes cargados de madera y brea, listos para arder en mitad de la formación púnica.',
    summaryIbero:
      'En secreto, la coalición prepara los brulotes terrestres: carros de bueyes con cuernos encendidos destinados a desorganizar las líneas y espantar a los elefantes.',
    phaseNotes: [
      'Escaramuza: Primeros carros ardiendo siembran confusión en la vanguardia.',
      'Posición: La loma de señales coordina el momento exacto del ataque.',
      'Batalla: Víspera del combate definitivo que marcó el destino de Amílcar.',
    ],
    teachingPoint:
      'El historiador Apiano relató esta estratagema de Orisón con carros incendiados y teas atadas a los cuernos de los bueyes.',
  },
  {
    level: 20,
    year: '228 a. C.',
    title: 'Batalla de Helike',
    region: 'Helike (228 a. C.)',
    summaryCartago:
      'En el choque final de Helike, el fuego y el caos rompen el orden de batalla. Históricamente, Amílcar Barca murió al cubrir la retirada para salvar a sus hijos Aníbal y Asdrúbal, dejando en sus manos un imperio ibérico que marcaría la Segunda Guerra Púnica.',
    summaryIbero:
      'La coalición de Orisón consigue detener a Amílcar en Helike mediante la astucia, el fuego y la unidad de los pueblos íberos. Aunque Cartago regresaría bajo Asdrúbal y Aníbal, la victoria demostró la fuerza de la resistencia peninsular.',
    phaseNotes: [
      'Escaramuza: Choque abierto entre las alas mientras resuenan los cuernos.',
      'Posición: El paso del fuego decide si se mantiene firme la línea.',
      'Batalla: Duelo final en Helike; culmina la campaña 237–228 a. C.',
    ],
    teachingPoint:
      'La muerte de Amílcar en el 228 a. C. dio paso al mando de su yerno Asdrúbal (fundador de Qart Hadasht) y, después, al célebre Aníbal.',
  },
];

export function getHistoryEntry(level: number): HistoryChronicleEntry {
  return HISTORY_CHRONICLE[Math.max(0, Math.min(HISTORY_CHRONICLE.length - 1, level - 1))];
}

// Niveles cuya historia ya está desbloqueada: el nivel 1 siempre sirve de prólogo;
// además, todo nivel completado y el nivel actual en curso.
export function isLevelHistoryUnlocked(save: FactionSave, level: number): boolean {
  if (level === 1) return true;
  if (save.completedLevels.includes(level)) return true;
  return level <= save.highestUnlockedLevel;
}

// Cuántas fases (1..3) tienen sus notas narradas desbloqueadas en un nivel.
export function getUnlockedPhaseCount(save: FactionSave, level: number): 0 | 1 | 2 | 3 {
  if (save.completedLevels.includes(level)) return 3;
  if (level === save.currentLevel) {
    if (save.shopOpen) return 3;
    return Math.min(3, save.currentPhase + 1) as 1 | 2 | 3;
  }
  if (level === 1 && save.completedLevels.length === 0) {
    return 1;
  }
  if (level <= save.highestUnlockedLevel) return 1;
  return 0;
}

export function getCompletedChronicleCount(save: FactionSave): number {
  return save.completedLevels.length;
}

export function buildNarrationScript(
  entry: HistoryChronicleEntry,
  faction: FactionId,
  unlockedPhases: 0 | 1 | 2 | 3
): string {
  const summary = faction === 'cartago' ? entry.summaryCartago : entry.summaryIbero;
  const parts: string[] = [
    `Nivel ${entry.level}. ${entry.title}. Año ${entry.year}, ${entry.region}.`,
    summary,
  ];
  for (let i = 0; i < unlockedPhases; i += 1) {
    parts.push(`Fase ${i + 1}. ${entry.phaseNotes[i]}`);
  }
  parts.push(`Dato histórico: ${entry.teachingPoint}`);
  return parts.join(' ');
}
