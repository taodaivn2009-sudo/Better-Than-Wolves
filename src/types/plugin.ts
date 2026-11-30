export type Locale = 'vi' | 'en';

export type WorkspaceSection =
  | 'overview'
  | 'simulator'
  | 'codex'
  | 'cicd-lobby'
  | 'gui-preview'
  | 'code'
  | 'config';

export interface LocalizedText {
  vi: string;
  en: string;
}

export interface TechAge {
  id: number;
  key: string;
  name: LocalizedText;
  subtitle: LocalizedText;
  unlockCondition: LocalizedText;
  machines: string[];
  keyRecipes: LocalizedText[];
  quests: {
    id: string;
    type: 'main' | 'side' | 'explore' | 'craft' | 'build' | 'produce';
    title: LocalizedText;
    objective: LocalizedText;
    reward: LocalizedText;
  }[];
  rewards: LocalizedText[];
}

export type MachineCategory = 'generator' | 'transmission' | 'processing' | 'thermal' | 'automation';

export interface MachineSpec {
  id: string;
  name: LocalizedText;
  category: MachineCategory;
  age: number;
  functionDesc: LocalizedText;
  baseBlock: string;
  bedrockFallback: string;
  customModelData: number;
  requiredPower: number;
  requiredRpm: number;
  outputPower?: number;
  maxLoad?: number;
  energyConsumption: number;
  processingTicks: number;
  hasGui: boolean;
  recipeSummary: LocalizedText;
  operationalCheck: LocalizedText;
}

export interface CraftingRecipe {
  id: string;
  station:
    | 'Primitive'
    | 'Crafting Stump'
    | 'Mill Stone'
    | 'Mechanical Saw'
    | 'Kiln'
    | 'Cauldron'
    | 'Crucible'
    | 'Soulforge';
  age: number;
  name: LocalizedText;
  inputs: string[];
  outputs: string[];
  byproduct?: string;
  durationSec: number;
  requiredPower: number;
  successRate: number;
  category: 'material' | 'hemp' | 'metallurgy' | 'food' | 'machine';
}

export interface CropSpec {
  id: string;
  name: LocalizedText;
  stages: number;
  growthMinutes: number;
  minLight: number;
  requiresMoisture: boolean;
  soilQualityBonus: string;
  weedRisk: string;
  drops: string;
  keyUse: LocalizedText;
}

export interface AnimalSpec {
  id: string;
  name: LocalizedText;
  favoriteFood: string;
  hungerIntervalMin: number;
  breedCooldownMin: number;
  minPenBlocks: number;
  products: string;
  protectionNote: LocalizedText;
}

export interface FoodSpec {
  id: string;
  name: LocalizedText;
  station: string;
  hungerRestore: number;
  saturation: number;
  qualityTiers: string;
  poisonRisk: string;
  shelfLifeHours: number;
  ingredients: string;
}

export interface PluginSourceFile {
  path: string;
  phase: number;
  module: string;
  language: 'java' | 'yaml' | 'sql' | 'kotlin' | 'markdown' | 'json' | 'shell';
  summary: LocalizedText;
  content: string;
}

export interface PhaseReport {
  phase: number;
  title: LocalizedText;
  modules: string[];
  checks: LocalizedText[];
}

export interface PluginConfigState {
  language: 'vi' | 'en';
  databaseType: 'sqlite' | 'mysql';
  mysqlHost: string;
  mysqlPort: number;
  mysqlDatabase: string;
  autoSaveSeconds: number;
  backupIntervalMinutes: number;
  windMillMaxPower: number;
  windMillSailsMax: number;
  waterWheelMaxPower: number;
  handCrankPower: number;
  maxAxleDistance: number;
  maxMachinesPerChunk: number;
  maxNetworkNodes: number;
  machineTickInterval: number;
  craftingSpeedMultiplier: number;
  cropGrowthMultiplier: number;
  weedSpawnRate: number;
  animalHungerRate: number;
  animalBreedingMultiplier: number;
  foodSpoilageEnabled: boolean;
  foodPoisoningChance: number;
  keepInventoryOnDeath: boolean;
  preserveProgressionOnDeath: boolean;
  bedrockCompatibility: boolean;
  resourcePackFallback: boolean;
  enableFarming: boolean;
  enableAnimals: boolean;
  enableFood: boolean;
  enableQuests: boolean;
  profilerDebugMode: boolean;
  // Upgrade: Resource Pack & Resource Lobby config
  resourcePackEnabled: boolean;
  resourcePackVersion: string;
  javaPackUrl: string;
  javaPackSha1: string;
  javaPackRequired: boolean;
  bedrockPackEnabled: boolean;
  bedrockUseGeyserPack: boolean;
  bedrockPackRequired: boolean;
  packRetryEnabled: boolean;
  packRetryLimit: number;
  lobbyEnabled: boolean;
  lobbyWorld: string;
  lobbyX: number;
  lobbyY: number;
  lobbyZ: number;
  destinationWorld: string;
  destinationFallbackSpawn: boolean;
  lobbyTimeoutSeconds: number;
  lobbyRequireButton: boolean;
  lobbyRequireDownload: boolean;
  lobbyAllowSkip: boolean;
  lobbyKickOnRepeatedDecline: boolean;
  lobbyBlockMovement: boolean;
  lobbyBlockInteraction: boolean;
  lobbyBlockDamage: boolean;
  lobbyBlockCommands: boolean;
  lobbyBlockTeleport: boolean;
}

export type GridNodeType =
  | 'empty'
  | 'windmill'
  | 'waterwheel'
  | 'handcrank'
  | 'axle'
  | 'gearbox'
  | 'clutch'
  | 'junction'
  | 'millstone'
  | 'saw'
  | 'bellows'
  | 'pulley'
  | 'screwpump'
  | 'planter';

export interface GridCell {
  row: number;
  col: number;
  type: GridNodeType;
  redstonePowered: boolean;
  sails: number;
  waterFlow: number;
  obstructed: boolean;
}

export interface SolvedCellState {
  powered: boolean;
  rpm: number;
  torque: number;
  power: number;
  maxLoad: number;
  currentLoad: number;
  efficiency: number;
  distanceFromSource: number;
  overloaded: boolean;
  loopDetected: boolean;
  stalled: boolean;
  statusText: string;
}
