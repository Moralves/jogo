import { ERA_01_DATA } from './era-01.data';
import { EraDefinition } from './era.models';

export const ERAS_REGISTRY: Readonly<Record<string, EraDefinition>> = {
  [ERA_01_DATA.id]: ERA_01_DATA,
};

export const DEFAULT_ERA_ID = ERA_01_DATA.id;

export function getEraDefinition(eraId: string): EraDefinition {
  const era = ERAS_REGISTRY[eraId];
  if (!era) {
    throw new Error(`Unknown era definition: "${eraId}"`);
  }
  return era;
}
