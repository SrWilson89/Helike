// =============================================================================
// Diálogos históricos y narrativos para ambos bandos (20 niveles + momentos clave)
// =============================================================================

import { FactionId } from './config';

export type PortraitId =
  | 'amilcar'
  | 'asdrubal'
  | 'anibal'
  | 'orison'
  | 'jefe_oretano'
  | 'jefe_contestano';

export interface DialogueLine {
  speaker: string;
  role: string;
  portrait: PortraitId;
  text: string;
}

export interface LevelDialogueSet {
  intro: DialogueLine[];
  outro: DialogueLine[];
}

const CARTAGO_LEVELS: Record<number, LevelDialogueSet> = {
  1: {
    intro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Gadir nos abre sus puertas en el 237 a. C. Sicilia se perdió, pero aquí en Iberia forjaremos un ejército invencible y pagaremos cada deuda de Cartago.' },
      { speaker: 'Asdrúbal', role: 'Yerno y lugarteniente', portrait: 'asdrubal', text: 'Las tribus turdetanas vigilan la costa. Un ataque firme asegurará el desembarco.' },
    ],
    outro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'La cabeza de puente es nuestra. Tratad con justicia a los rendidos; necesitaremos aliados.' },
    ],
  },
  2: {
    intro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Las salinas del estuario financian cualquier guerra. No dejéis que los exploradores íberos cierren el paso.' },
    ],
    outro: [
      { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: 'El camino al río Betis queda despejado. Los mercenarios empiezan a respetar vuestro estandarte.' },
    ],
  },
  3: {
    intro: [
      { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: 'El vado del Betis es el único cruce firme. Controladlo antes de que lleguen refuerzos de la campiña.' },
    ],
    outro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Dominar los ríos es dominar el comercio. Pronto marcharemos hacia el corazón de la sierra.' },
    ],
  },
  4: {
    intro: [
      { speaker: 'Aníbal (joven)', role: 'Hijo de Amílcar', portrait: 'anibal', text: 'Padre, ¿me dejarás ver cómo despliega la caballería númida entre los olivares?' },
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Observa bien, Aníbal: en la llanura vence la lanza, pero entre olivos manda la disciplina.' },
    ],
    outro: [
      { speaker: 'Aníbal (joven)', role: 'Hijo de Amílcar', portrait: 'anibal', text: 'Los jinetes entran, hieren y desaparecen antes de que puedan devolver el golpe. ¡Qué maniobra!' },
    ],
  },
  5: {
    intro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Los régulos de la campiña dudan en Carmo. Una victoria decidida sellará nuestro pacto en todo el valle.' },
    ],
    outro: [
      { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: 'Los pueblos del sur se someten. Ahora los ojos se vuelven hacia la plata de Sierra Morena.' },
    ],
  },
  6: {
    intro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Las minas de plata son la sangre de Cartago. Los serranos se esconden tras cada peña.' },
    ],
    outro: [
      { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: 'Ya controlamos las caravanas del cobre. El tributo nos permitirá reclutar caballería pesada.' },
    ],
  },
  7: {
    intro: [
      { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: 'Cástulo es la joya minera de Oretania. Mantened a los honderos lejos de las fundiciones.' },
    ],
    outro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Con la plata de Cástulo fundaremos una base permanente en la costa de levante.' },
    ],
  },
  8: {
    intro: [
      { speaker: 'Aníbal (joven)', role: 'Hijo de Amílcar', portrait: 'anibal', text: 'Dicen que los jabalineros de la sierra atacan desde las alturas y luego se esfuman.' },
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Que nuestros escudos libio-fenicios mantengan la línea sin romper la moral.' },
    ],
    outro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'El desfiladero cede. Hasta las montañas de Iberia aprenden a temer a Cartago.' },
    ],
  },
  9: {
    intro: [
      { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: 'Han incendiado el puente sobre el Guadarmena. Solo queda cruzar el vado del fresno.' },
    ],
    outro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Cuidado con ese uso del fuego. Las bestias de guerra odian las llamas más que al hierro.' },
    ],
  },
  10: {
    intro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Un fortín oretano bloquea el paso al altiplano. Si cae hoy, toda la sierra abrirá camino hacia el mar.' },
    ],
    outro: [
      { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: 'Los oretanos se repliegan... pero hablan de un rey llamado Orisón que busca unir a todas las tribus.' },
    ],
  },
  11: {
    intro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Divisamos el Mediterráneo en tierras contestanas. Aquí erigiremos nuestra nueva capital.' },
    ],
    outro: [
      { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: 'La costa está asegurada. Ordenaré traer obreros desde Gadir y Cartago.' },
    ],
  },
  12: {
    intro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'La llamaremos Akra Leuké, la Ciudadela Blanca. Defended las obras mientras levantan el muro.' },
    ],
    outro: [
      { speaker: 'Aníbal (joven)', role: 'Hijo de Amílcar', portrait: 'anibal', text: 'Desde esta colina se ve todo el mar y la llanura de Helike.' },
    ],
  },
  13: {
    intro: [
      { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: 'Interceptad a los emisarios de Orisón. Si unen a bastetanos y contestanos, seremos minoría.' },
    ],
    outro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Aunque detuvimos a algunos, su mensaje ya arde en las colinas. Se aproxima la tormenta.' },
    ],
  },
  14: {
    intro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'El agua escasea en la senda del esparto. Tomad el pozo antes de que nos rodeen.' },
    ],
    outro: [
      { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: 'Nuestros espías confirman que Orisón prepara carros cargados de brea y madera seca.' },
    ],
  },
  15: {
    intro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'La liga de Orisón se reúne en el santuario del monte. Rompamos su estandarte antes de que marche sobre Helike.' },
    ],
    outro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'El invierno se cierra sobre Akra Leuké. En el 228 a. C. pondremos sitio a Helike.' },
    ],
  },
  16: {
    intro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Helike resiste frente a nosotros. Quiero la loma de los almendros antes de que caiga la tarde.' },
    ],
    outro: [
      { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: 'Los sitiados han pedido ayuda a Orisón. Su ejército entero avanza por el valle.' },
    ],
  },
  17: {
    intro: [
      { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: 'Defended las líneas de asedio. Si rompen nuestra empalizada, nos envolverán con fuego.' },
    ],
    outro: [
      { speaker: 'Aníbal (joven)', role: 'Hijo de Amílcar', portrait: 'anibal', text: 'Oímos el bramido de bueyes a lo lejos. No me fío de las intenciones de Orisón.' },
    ],
  },
  18: {
    intro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Orisón se aproxima por los vados del Vinalopó. Mantened a los elefantes lejos de las chispas.' },
    ],
    outro: [
      { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: 'Mañana se decidirá el destino de Iberia. Todas nuestras fuerzas convergen ante Helike.' },
    ],
  },
  19: {
    intro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Las colinas arden con teas encendidas. Si nuestros lanceros abren paso hoy, caerán sobre la trampa de Orisón.' },
    ],
    outro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: 'Despejad la línea. Que Cartago y la historia recuerden esta jornada.' },
    ],
  },
  20: {
    intro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: '¡Helike, 228 a. C.! Orisón espera que el fuego quebrante a nuestras bestias y a nuestra línea. ¡Permaneced junto a mi estandarte y cambiad el destino de Iberia!' },
      { speaker: 'Aníbal (joven)', role: 'Hijo de Amílcar', portrait: 'anibal', text: 'Padre, estoy contigo. ¡Por Cartago y por los Barca!' },
    ],
    outro: [
      { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: '¡Helike ha caído y Orisón ha sido vencido! Donde el destino quiso mi muerte, hemos levantado un imperio.' },
    ],
  },
};

const IBERO_LEVELS: Record<number, LevelDialogueSet> = {
  1: {
    intro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Los barcos de Cartago han tocado Gadir en el 237 a. C. Dicen venir a comerciar, pero marchan con hierro y bestias.' },
      { speaker: 'Jefe contestano', role: 'Aliado de la costa', portrait: 'jefe_contestano', text: 'Golpeemos su vanguardia en las marismas antes de que levanten un campamento.' },
    ],
    outro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Sabrán que Iberia no es un botín fácil como sus islas del mar.' },
    ],
  },
  2: {
    intro: [
      { speaker: 'Jefe oretano', role: 'Capitán de vanguardia', portrait: 'jefe_oretano', text: 'Disputad las salinas. Sin plata ni sal, sus mercenarios se volverán contra Amílcar.' },
    ],
    outro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Bien luchado. Replieguemos las fuerzas hacia los vados del río Betis.' },
    ],
  },
  3: {
    intro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Un río es el mejor escudo de nuestra tierra. Que los púnicos paguen cada paso en el vado.' },
    ],
    outro: [
      { speaker: 'Jefe contestano', role: 'Aliado de la costa', portrait: 'jefe_contestano', text: 'Sus líneas han vacilado cuando les flanqueamos. Recordad esa lección.' },
    ],
  },
  4: {
    intro: [
      { speaker: 'Jefe oretano', role: 'Capitán de vanguardia', portrait: 'jefe_oretano', text: 'La torre vigía entre los olivares nos da ventaja. Que los caetratos se muevan entre las ramas.' },
    ],
    outro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Nuestras falcatas pesan más que sus lanzas en el cuerpo a cuerpo.' },
    ],
  },
  5: {
    intro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Los ancianos de Carmo nos observan. Si vencemos aquí, se unirán a nuestra causa en lugar de doblar la rodilla.' },
    ],
    outro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Pese a la presión de Cartago, la llama de la resistencia sigue viva camino a la sierra.' },
    ],
  },
  6: {
    intro: [
      { speaker: 'Jefe oretano', role: 'Capitán serrano', portrait: 'jefe_oretano', text: 'Amílcar codicia nuestras minas de plata. En la sierra cada colina es una fortaleza para nuestros lanceros.' },
    ],
    outro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Hemos salvado las recuas de mineral. Ahora reunamos a los pueblos de Cástulo.' },
    ],
  },
  7: {
    intro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Cástulo no debe caer intacta. Prended antorchas y enseñadles cómo arde nuestra madera seca.' },
    ],
    outro: [
      { speaker: 'Jefe contestano', role: 'Aliado de la costa', portrait: 'jefe_contestano', text: '¿Visteis cómo se asustan sus caballos ante las llamas? Tengo una idea para sus elefantes.' },
    ],
  },
  8: {
    intro: [
      { speaker: 'Jefe oretano', role: 'Capitán serrano', portrait: 'jefe_oretano', text: 'En el Paso de los Buitres solo caben pocos hombres de frente. Hostigad y retroceded.' },
    ],
    outro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Ningún ejército extranjero entiende estas gargantas como nuestros hijos.' },
    ],
  },
  9: {
    intro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'El puente arde sobre el Guadarmena. Que intenten cruzar bajo lluvia de jabalinas.' },
    ],
    outro: [
      { speaker: 'Jefe contestano', role: 'Aliado de la costa', portrait: 'jefe_contestano', text: 'El fuego sembró el pánico incluso entre los veteranos libio-fenicios.' },
    ],
  },
  10: {
    intro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: '¡Defended el fortín de Oretania! Si ganamos tiempo, forjaremos la gran coalición.' },
    ],
    outro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'El nombre de la coalición ya cruza las montañas hasta la costa de levante.' },
    ],
  },
  11: {
    intro: [
      { speaker: 'Jefe contestano', role: 'Aliado de la costa', portrait: 'jefe_contestano', text: 'Amílcar marcha por nuestra costa para levantar una fortaleza blanca. Detened sus columnas.' },
    ],
    outro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Cada retraso que le imponemos nos da tiempo para preparar los carros de bueyes.' },
    ],
  },
  12: {
    intro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Golpead los cimientos de Akra Leuké. Que no duerman tranquilos ni tras sus muros blancos.' },
    ],
    outro: [
      { speaker: 'Jefe oretano', role: 'Capitán serrano', portrait: 'jefe_oretano', text: 'Los emisarios ya parten hacia el norte y el interior.' },
    ],
  },
  13: {
    intro: [
      { speaker: 'Jefe contestano', role: 'Aliado de la costa', portrait: 'jefe_contestano', text: 'La caballería púnica busca a nuestros mensajeros. ¡Proteged la encrucijada!' },
    ],
    outro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Los clanes bastetanos y contestanos han jurado venir a nuestro llamado.' },
    ],
  },
  14: {
    intro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'La sed y el polvo son aliados de los íberos. No cedáis el pozo de la estepa.' },
    ],
    outro: [
      { speaker: 'Jefe oretano', role: 'Capitán serrano', portrait: 'jefe_oretano', text: 'Los carros de bueyes cargados con leña y pez ya están listos.' },
    ],
  },
  15: {
    intro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Hoy sellamos la liga ante el altar de piedra. ¡Pueblos de Iberia, uníos contra el invasor!' },
    ],
    outro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Ya no somos tribus aisladas. Somos un solo ejército dispuesto a salvar Helike.' },
    ],
  },
  16: {
    intro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Helike nos aguarda asediada en el 228 a. C. Tomemos la loma de los almendros para vigilar a Amílcar.' },
    ],
    outro: [
      { speaker: 'Jefe contestano', role: 'Aliado de la costa', portrait: 'jefe_contestano', text: 'Desde la loma divisamos sus filas de elefantes. Ya sabemos cómo romperlas.' },
    ],
  },
  17: {
    intro: [
      { speaker: 'Jefe oretano', role: 'Capitán serrano', portrait: 'jefe_oretano', text: 'Hostigad sus empalizadas con fuego y jabalinas. Que teman salir de la trinchera.' },
    ],
    outro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Sus flancos están nerviosos. Los carros incendiados decidirán el alba.' },
    ],
  },
  18: {
    intro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Mantened el vado del Vinalopó y cubrid el avance de nuestros bueyes.' },
    ],
    outro: [
      { speaker: 'Jefe contestano', role: 'Aliado de la costa', portrait: 'jefe_contestano', text: 'Toda la coalición canta junto a las hogueras. Mañana caerá el estandarte de Barca.' },
    ],
  },
  19: {
    intro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'Prended las teas en lo alto de la colina. Que Amílcar crea que le ofrecemos parlamento hasta el último instante.' },
    ],
    outro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: 'La trampa está tendida. ¡Mañana en Helike el fuego dictará sentencia!' },
    ],
  },
  20: {
    intro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: '¡Llegó el día de Helike! ¡Lanzad los carros de bueyes incendiados contra las bestias de Amílcar y quebrad el orgullo de Cartago!' },
      { speaker: 'Jefe contestano', role: 'Aliado de la costa', portrait: 'jefe_contestano', text: '¡Por Iberia libre! ¡Por nuestros hogares y montañas!' },
    ],
    outro: [
      { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: '¡Los elefantes huyen entre llamas y el ejército púnico se quiebra! Iberia permanece libre.' },
    ],
  },
};

export function getLevelDialogue(faction: FactionId, level: number): LevelDialogueSet {
  const table = faction === 'cartago' ? CARTAGO_LEVELS : IBERO_LEVELS;
  return table[level] ?? table[1];
}

export function getBattleCueLine(
  faction: FactionId,
  cue: 'general_danger' | 'elephant_panic' | 'rout'
): DialogueLine {
  if (faction === 'cartago') {
    if (cue === 'general_danger') {
      return { speaker: 'Asdrúbal', role: 'Lugarteniente', portrait: 'asdrubal', text: '¡Cerrad filas en torno a Amílcar! ¡El estandarte no puede caer!' };
    }
    if (cue === 'elephant_panic') {
      return { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: '¡Las bestias arden y pierden el juicio! ¡Apartaos de su paso!' };
    }
    return { speaker: 'Amílcar Barca', role: 'Estratega de Cartago', portrait: 'amilcar', text: '¡Un flanco se rompe! ¡Acercad a los fugitivos a mi aura para reagruparlos!' };
  } else {
    if (cue === 'general_danger') {
      return { speaker: 'Jefe contestano', role: 'Aliado de la costa', portrait: 'jefe_contestano', text: '¡Escudos delante de Orisón! ¡No permitáis que lo rodeen!' };
    }
    if (cue === 'elephant_panic') {
      return { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: '¡El fuego funciona! ¡Las bestias de Cartago se vuelven contra sus propias filas!' };
    }
    return { speaker: 'Orisón', role: 'Rey de los oretanos', portrait: 'orison', text: '¡Mantened la calma! ¡Volved al alcance de mi voz y recuperad el ánimo!' };
  }
}

export const FINALE_CONTENT: Record<
  FactionId,
  {
    title: string;
    subtitle: string;
    speech: string;
    speaker: string;
    portrait: PortraitId;
    historicalNote: string;
  }
> = {
  cartago: {
    title: '¡Victoria de Cartago en Helike!',
    subtitle: '228 a. C. · Iberia bajo el águila de los Barca',
    speech:
      '¡Soldados de Libia, Iberia y Numidia! Resistimos las llamas de Orisón, mantuvimos firme la línea y hoy Helike abre sus puertas. Con esta victoria, Cartago no solo asegura la plata y el mar, sino un legado que perdurará en el nombre de mi hijo Aníbal.',
    speaker: 'Amílcar Barca',
    portrait: 'amilcar',
    historicalNote:
      'Nota histórica: En la historia real, Orisón derrotó a Amílcar Barca ante Helike (229/228 a. C.) usando carros de bueyes incendiados que sembraron el pánico en el ejército púnico; Amílcar pereció al retirarse (probablemente ahogado en un río). Ganar el nivel 20 con Cartago representa una historia alternativa en la que el general sobrevive y vence.',
  },
  ibero: {
    title: '¡Triunfo de la Coalición en Helike!',
    subtitle: '228 a. C. · Iberia resiste al fuego y a la falcata',
    speech:
      '¡Pueblos de Oretania, Contestania y Bastetania! Los que creían invencibles sus bestias y escudos huyen ante vuestros brulotes y vuestro coraje. Hoy habéis demostrado que nuestra tierra no tiene dueño salvo quienes la defienden.',
    speaker: 'Orisón, rey de los oretanos',
    portrait: 'orison',
    historicalNote:
      'Nota histórica: Según Diodoro Sículo y Apiano, Orisón realmente venció a Amílcar Barca en Helike (hacia el 228 a. C.) empleando carros cargados de tea y madera ardiendo tirados por bueyes. La reconstrucción detallada de los 20 enfrentamientos previos combina lugares reales (Gadir, Cástulo, Akra Leuké, Helike) con episodios de ficción táctica.',
  },
};
