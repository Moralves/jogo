export type ExhibitOrigin = 'MUNDO' | 'BRASIL';

export interface HistoricalSource {
  readonly label: string;
  readonly institution: string;
  readonly reference: string;
}

export interface ExhibitDefinition {
  readonly id: string;
  readonly order: number;
  readonly year: string;
  readonly title: string;
  readonly subtitle: string;
  readonly origin: ExhibitOrigin;
  readonly location: string;
  readonly shortDescription: string;
  readonly historicalImpact: string;
  readonly source: HistoricalSource;
  readonly worldX: number;
  readonly interactRadius: number;
  readonly textureKey: string;
  readonly accentColor: number;
  readonly displayScale: number;
}

export interface EraAssetsManifest {
  readonly bgFarKey: string;
  readonly bgFarPath: string;
  readonly bgMidKey: string;
  readonly bgMidPath: string;
  readonly playerKey: string;
  readonly playerPath: string;
  readonly exhibits: readonly {
    readonly key: string;
    readonly path: string;
  }[];
}

export interface EraPalette {
  readonly primaryHex: string;
  readonly secondaryHex: string;
  readonly primaryColor: number;
  readonly secondaryColor: number;
  readonly ambientOverlayColor: number;
}

export interface EraDefinition {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly period: string;
  readonly summary: string;
  readonly completionMessage: string;
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly floorY: number;
  readonly playerStartX: number;
  readonly minWalkX: number;
  readonly maxWalkX: number;
  readonly palette: EraPalette;
  readonly assets: EraAssetsManifest;
  readonly exhibits: readonly ExhibitDefinition[];
}
