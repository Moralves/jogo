export type CharacterId = 'male' | 'female';

export interface CharacterDefinition {
  readonly id: CharacterId;
  readonly displayName: string;
  readonly label: string;
  readonly roleLabel: string;
  readonly portraitAlt: string;
  readonly textureKey: string;
  readonly sheetPath: string;
  readonly portraitPath: string;
  readonly idleAnimKey: string;
  readonly walkAnimKey: string;
  readonly accentHex: string;
}
