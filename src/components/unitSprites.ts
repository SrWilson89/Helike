import { UnitId } from '../game/config';
import infLibio from '../assets/units/inf_libio.png';
import infIbera from '../assets/units/inf_ibera.png';
import honderosBal from '../assets/units/honderos_bal.png';
import lancerosCar from '../assets/units/lanceros_car.png';
import cabNumida from '../assets/units/cab_numida.png';
import cabPesada from '../assets/units/cab_pesada.png';
import elefante from '../assets/units/elefante.png';
import amilcar from '../assets/units/amilcar.png';
import falcata from '../assets/units/falcata.png';
import caetratos from '../assets/units/caetratos.png';
import escutarios from '../assets/units/escutarios.png';
import honderosIb from '../assets/units/honderos_ib.png';
import lancerosIb from '../assets/units/lanceros_ib.png';
import cabIbera from '../assets/units/cab_ibera.png';
import carroFuego from '../assets/units/carro_fuego.png';
import orison from '../assets/units/orison.png';

// Miniaturas pixeladas (128x128 RGBA) para las 16 unidades históricas
export const UNIT_SPRITES: Record<UnitId, string> = {
  // Cartago
  inf_libio: infLibio,
  inf_ibera: infIbera,
  honderos_bal: honderosBal,
  lanceros_car: lancerosCar,
  cab_numida: cabNumida,
  cab_pesada: cabPesada,
  elefante: elefante,
  amilcar: amilcar,
  // Coalición íbera / oretana
  falcata: falcata,
  caetratos: caetratos,
  escutarios: escutarios,
  honderos_ib: honderosIb,
  lanceros_ib: lancerosIb,
  cab_ibera: cabIbera,
  carro_fuego: carroFuego,
  orison: orison,
};
