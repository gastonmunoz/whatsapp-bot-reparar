import { Intent } from '../types';

export interface IntentDef {
  id: Intent;
  description: string;
}

/** The 4 intents ReparAR recognizes. Keep this list tight - scope discipline. */
export const INTENTS: IntentDef[] = [
  {
    id: 'diagnose_repair',
    description:
      'El usuario describe o muestra un desperfecto del hogar y quiere saber qué es, qué tan grave es y si puede arreglarlo solo. Tipico cuando manda una foto.',
  },
  {
    id: 'diy_steps',
    description:
      'El usuario ya sabe cual es el problema y pide los pasos concretos para arreglarlo el mismo, o que herramientas y materiales necesita.',
  },
  {
    id: 'fair_price',
    description:
      'El usuario pregunta cuanto deberia costar contratar a un profesional para el arreglo, o si un presupuesto que le pasaron es justo.',
  },
  {
    id: 'general',
    description:
      'Saludo, pregunta de seguimiento, aclaracion, o cualquier mensaje que no encaja en las otras categorias.',
  },
];

export const DEFAULT_INTENT: Intent = 'general';
