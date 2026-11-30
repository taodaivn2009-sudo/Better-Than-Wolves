import JSZip from 'jszip';
import { CORE_SOURCE_FILES } from '../data/javaSourcesCore';
import { MECHANICAL_SOURCE_FILES } from '../data/javaSourcesMechanical';
import { SYSTEMS_SOURCE_FILES } from '../data/javaSourcesSystems';
import { UPGRADE_SOURCE_FILES } from '../data/javaSourcesUpgrade';
import { PluginConfigState, PluginSourceFile } from '../types/plugin';

export function generateConfigYml(cfg: PluginConfigState): string {
  return `# BetterThanWolves: Paper Edition 26.3 — Configuration
# All parameters can be hot-reloaded via /btw admin reload

general:
  language: "${cfg.language}" # vi | en
  plugin-id: "BetterThanWolves"

database:
  type: "${cfg.databaseType}" # sqlite | mysql
  auto-save-seconds: ${cfg.autoSaveSeconds}
  backup-interval-minutes: ${cfg.backupIntervalMinutes}
  mysql:
    host: "${cfg.mysqlHost}"
    port: ${cfg.mysqlPort}
    database: "${cfg.mysqlDatabase}"
    username: "btw_user"
    password: "CHANGE_ME"

resource-pack:
  enabled: ${cfg.resourcePackEnabled}
  version: "${cfg.resourcePackVersion}"
  java:
    url: "${cfg.javaPackUrl}"
    sha1: "${cfg.javaPackSha1}"
    required: ${cfg.javaPackRequired}
  bedrock:
    enabled: ${cfg.bedrockPackEnabled}
    use-geyser-pack: ${cfg.bedrockUseGeyserPack}
    required: ${cfg.bedrockPackRequired}
  retry:
    enabled: ${cfg.packRetryEnabled}
    max-attempts: ${cfg.packRetryLimit}

survival:
  # Mandatory Non-Hardcore Survival Rules
  keep-inventory: ${cfg.keepInventoryOnDeath}
  preserve-progression-on-death: ${cfg.preserveProgressionOnDeath}
  hardcore-death-ban: false
  wipe-quests-on-death: false

mechanical:
  max-axle-distance: ${cfg.maxAxleDistance}
  prevent-infinite-loops: true
  wind-mill:
    max-power: ${cfg.windMillMaxPower}
    max-sails: ${cfg.windMillSailsMax}
  water-wheel:
    max-power: ${cfg.waterWheelMaxPower}
  hand-crank:
    power: ${cfg.handCrankPower}

crafting:
  speed-multiplier: ${cfg.craftingSpeedMultiplier.toFixed(2)}
  block-vanilla-bypass: true

farming:
  growth-multiplier: ${cfg.cropGrowthMultiplier.toFixed(2)}
  weed-spawn-rate: ${cfg.weedSpawnRate.toFixed(2)}

animals:
  hunger-rate: ${cfg.animalHungerRate.toFixed(2)}
  breeding-multiplier: ${cfg.animalBreedingMultiplier.toFixed(2)}
  prevent-starvation-death: true

food:
  spoilage-enabled: ${cfg.foodSpoilageEnabled}
  poisoning-chance: ${cfg.foodPoisoningChance.toFixed(2)}

bedrock:
  enabled: ${cfg.bedrockCompatibility}
  resource-pack-fallback: ${cfg.resourcePackFallback}
  single-tap-confirm-gui: true

modules:
  farming: ${cfg.enableFarming}
  animals: ${cfg.enableAnimals}
  food: ${cfg.enableFood}
  quests: ${cfg.enableQuests}

performance:
  machine-tick-interval: ${cfg.machineTickInterval}
  max-machines-per-chunk: ${cfg.maxMachinesPerChunk}
  max-network-nodes: ${cfg.maxNetworkNodes}
  async-database-io: true
  debug-profiler: ${cfg.profilerDebugMode}
`;
}

export function generateResourceLobbyYml(cfg: PluginConfigState): string {
  return `# BetterThanWolves: Paper Edition 26.3 — Resource Lobby Configuration
# Hot-reload via /btw lobby reload

enabled: ${cfg.lobbyEnabled}

lobby:
  world: "${cfg.lobbyWorld}"
  x: ${cfg.lobbyX.toFixed(1)}
  y: ${cfg.lobbyY.toFixed(1)}
  z: ${cfg.lobbyZ.toFixed(1)}
  yaw: 0.0
  pitch: 0.0
  max-radius: 18.0

destination:
  world: "${cfg.destinationWorld}"
  fallback-to-spawn: ${cfg.destinationFallbackSpawn}

resource-pack:
  required: ${cfg.javaPackRequired}
  auto-send: ${cfg.resourcePackEnabled}
  retry-limit: ${cfg.packRetryLimit}
  timeout-seconds: ${cfg.lobbyTimeoutSeconds}

confirmation:
  require-button: ${cfg.lobbyRequireButton}
  require-successful-download: ${cfg.lobbyRequireDownload}
  allow-skip: ${cfg.lobbyAllowSkip}
  kick-on-repeated-decline: ${cfg.lobbyKickOnRepeatedDecline}

security:
  block-movement: ${cfg.lobbyBlockMovement}
  block-interaction: ${cfg.lobbyBlockInteraction}
  block-damage: ${cfg.lobbyBlockDamage}
  block-commands: ${cfg.lobbyBlockCommands}
  block-teleport: ${cfg.lobbyBlockTeleport}

messages:
  loading: "&6Đang tải BetterThanWolves Resource Pack..."
  success: "&aTài nguyên đã sẵn sàng! Hãy nhấn XÁC NHẬN VÀO GAME."
  failed: "&cKhông thể tải Resource Pack. Vui lòng thử tải lại hoặc thoát server."
  declined: "&cBạn đã từ chối Resource Pack bắt buộc. Hãy bấm THỬ TẢI LẠI."
  retry: "&eĐang thử tải lại..."
  waiting: "&7Vui lòng chờ trong sảnh."
`;
}

export function getAllProjectFiles(cfg: PluginConfigState): PluginSourceFile[] {
  const configFile: PluginSourceFile = {
    path: 'src/main/resources/config.yml',
    phase: 1,
    module: 'resources',
    language: 'yaml',
    summary: {
      vi: 'Tệp cấu hình máy chủ sinh động kèm cấu hình Resource Pack Java & Bedrock',
      en: 'Live server configuration including Java & Bedrock Resource Pack settings',
    },
    content: generateConfigYml(cfg),
  };

  const buildInfoProps: PluginSourceFile = {
    path: 'src/main/resources/build-info.properties',
    phase: 13,
    module: 'resources',
    language: 'yaml',
    summary: {
      vi: 'Tệp mẫu metadata bản build được Gradle/GitHub Actions tự điền khi biên dịch JAR',
      en: 'Gradle-filtered build metadata properties injected by GitHub Actions',
    },
    content: `plugin.version=\${version}
paper.api=Paper 26.3 (1.21.4-R0.1-SNAPSHOT)
java.version=21
build.timestamp=\${buildTimestamp}
git.commit=\${gitCommit}
`,
  };

  const liveLobbyYml: PluginSourceFile = {
    path: 'src/main/resources/resource-lobby.yml',
    phase: 15,
    module: 'resources',
    language: 'yaml',
    summary: {
      vi: 'Cấu hình sảnh chờ btw_resource_lobby sinh động từ bảng tinh chỉnh Studio',
      en: 'Live Resource Lobby configuration synced with your studio settings',
    },
    content: generateResourceLobbyYml(cfg),
  };

  const upgradeFiltered = UPGRADE_SOURCE_FILES.filter(
    (f) => f.path !== 'src/main/resources/resource-lobby.yml'
  );

  return [
    ...CORE_SOURCE_FILES.slice(0, 3),
    configFile,
    buildInfoProps,
    liveLobbyYml,
    ...CORE_SOURCE_FILES.slice(3),
    ...MECHANICAL_SOURCE_FILES,
    ...SYSTEMS_SOURCE_FILES,
    ...upgradeFiltered,
  ];
}

export async function exportGradleProjectZip(cfg: PluginConfigState): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('BetterThanWolves');
  if (!root) return;

  const files = getAllProjectFiles(cfg);
  for (const file of files) {
    root.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'BetterThanWolves-Paper-26.3-FullRepo.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
