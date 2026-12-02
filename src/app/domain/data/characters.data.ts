import { CharacterDefinition, CharacterId } from '../models/character.models';

export const DEFAULT_CHARACTER_ID: CharacterId = 'male';

export const CHARACTERS_DATA: readonly CharacterDefinition[] = [
  {
    id: 'male',
    displayName: 'Roberto',
    label: 'Masculino',
    roleLabel: 'Analista SOC · Masculino',
    portraitAlt: 'Retrato em pixel art do personagem Roberto (masculino), analista do museu CYBER ERA',
    textureKey: 'player-visitor',
    sheetPath: 'assets/characters/visitor-sheet.png',
    portraitPath: 'assets/characters/portrait-male.png',
    idleAnimKey: 'visitor-male-idle',
    walkAnimKey: 'visitor-male-walk',
    accentHex: '#38E58C',
  },
  {
    id: 'female',
    displayName: 'Carla',
    label: 'Feminino',
    roleLabel: 'Analista SOC · Feminino',
    portraitAlt: 'Retrato em pixel art da personagem Carla (feminino), analista do museu CYBER ERA',
    textureKey: 'player-visitor-female',
    sheetPath: 'assets/characters/visitor-female-sheet.png',
    portraitPath: 'assets/characters/portrait-female.png',
    idleAnimKey: 'visitor-female-idle',
    walkAnimKey: 'visitor-female-walk',
    accentHex: '#E8A849',
  },
] as const;

export function getCharacterDefinition(
  id: CharacterId | string | undefined
): CharacterDefinition {
  const found = CHARACTERS_DATA.find((character) => character.id === id);
  return found ?? CHARACTERS_DATA[0];
}

export function isValidCharacterId(value: unknown): value is CharacterId {
  return value === 'male' || value === 'female';
}
