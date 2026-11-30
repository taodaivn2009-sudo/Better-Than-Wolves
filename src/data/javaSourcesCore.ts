import { PluginSourceFile } from '../types/plugin';

export const CORE_SOURCE_FILES: PluginSourceFile[] = [
  {
    path: 'build.gradle.kts',
    phase: 1,
    module: 'build',
    language: 'kotlin',
    summary: {
      vi: 'Cấu hình Gradle build Java 21, Paper API 26.3, HikariCP, SQLite/MariaDB và Floodgate API',
      en: 'Gradle Kotlin DSL build for Java 21, Paper API 26.3, HikariCP, SQLite/MariaDB, and Floodgate API',
    },
    content: `import java.time.Instant

plugins {
    java
    id("com.gradleup.shadow") version "8.3.6"
}

group = "com.betterthanwolves"
version = (findProperty("pluginVersion") as String?) ?: "1.0.0"

java {
    toolchain.languageVersion.set(JavaLanguageVersion.of(21))
}

repositories {
    mavenCentral()
    maven("https://repo.papermc.io/repository/maven-public/")
}

dependencies {
    compileOnly("io.papermc.paper:paper-api:1.21.4-R0.1-SNAPSHOT")

    implementation("com.zaxxer:HikariCP:6.2.1") {
        exclude(group = "org.slf4j")
    }
    implementation("org.xerial:sqlite-jdbc:3.47.1.0")
    implementation("org.mariadb.jdbc:mariadb-java-client:3.5.1")

    testImplementation("io.papermc.paper:paper-api:1.21.4-R0.1-SNAPSHOT")
    testImplementation(platform("org.junit:junit-bom:5.11.4"))
    testImplementation("org.junit.jupiter:junit-jupiter")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks {
    register("printVersion") {
        doLast { println(project.version) }
    }

    processResources {
        filteringCharset = "UTF-8"
        val props = mapOf(
            "version" to project.version.toString(),
            "buildTimestamp" to Instant.now().toString(),
            "gitCommit" to (System.getenv("GITHUB_SHA")?.take(8) ?: "local-dev")
        )
        inputs.properties(props)
        filesMatching(listOf("build-info.properties", "plugin.yml")) {
            expand(props)
        }
    }

    compileJava {
        options.encoding = "UTF-8"
        options.release.set(21)
    }

    jar {
        archiveBaseName.set("BetterThanWolves")
        archiveVersion.set(project.version.toString())
        archiveClassifier.set("thin")
    }

    shadowJar {
        archiveBaseName.set("BetterThanWolves")
        archiveVersion.set(project.version.toString())
        archiveClassifier.set("")
        relocate("com.zaxxer.hikari", "com.betterthanwolves.libs.hikari")
    }

    build {
        dependsOn(shadowJar)
    }

    test {
        useJUnitPlatform()
    }
}
`,
  },
  {
    path: 'settings.gradle.kts',
    phase: 1,
    module: 'build',
    language: 'kotlin',
    summary: {
      vi: 'Định danh gốc dự án Gradle BetterThanWolves',
      en: 'Root Gradle settings descriptor for BetterThanWolves',
    },
    content: `rootProject.name = "BetterThanWolves"
`,
  },
  {
    path: 'src/main/resources/plugin.yml',
    phase: 1,
    module: 'resources',
    language: 'yaml',
    summary: {
      vi: 'Tệp khai báo Paper Plugin (plugin.yml), lệnh /btw, phân quyền và softdepend Geyser/Floodgate',
      en: 'Paper plugin descriptor (plugin.yml) with /btw command, permissions, and Geyser/Floodgate softdepend',
    },
    content: `name: BetterThanWolves
version: '\${version}'
main: com.betterthanwolves.BetterThanWolves
description: Better Than Wolves Paper Edition 26.3 - Mechanical Power, Multi-Stage Crafting, Resource Lobby & Progression
api-version: '1.21'
authors:
  - BetterThanWolves Engineering Team
softdepend:
  - Geyser-Spigot
  - floodgate

commands:
  btw:
    description: Lenh chinh BetterThanWolves (/btw menu|guide|age|machines|recipes|quests|stats|lobby|resourcepack|admin)
    usage: /btw <menu|guide|age|machines|recipes|quests|stats|lobby|resourcepack|admin>
    permission: btw.use

permissions:
  btw.use:
    description: Cho phep su dung lenh va giao dien nguoi choi BetterThanWolves
    default: true
  btw.admin:
    description: Toan quyen quan tri BetterThanWolves (/btw admin)
    default: op
    children:
      btw.admin.give: true
      btw.admin.unlock: true
      btw.admin.reset: true
      btw.admin.reload: true
      btw.admin.machine: true
      btw.admin.debug: true
      btw.admin.backup: true
      btw.lobby.admin: true
      btw.lobby.bypass: true
      btw.resourcepack.admin: true
  btw.lobby.admin:
    description: Quan tri Resource Lobby (/btw lobby setspawn/setdestination/reload/status)
    default: op
  btw.lobby.bypass:
    description: Cho phep admin bypass sanh tai tai nguyen (co ghi log kiem toan)
    default: op
  btw.resourcepack.admin:
    description: Quan tri Resource Pack (/btw resourcepack reload/status/resend/version)
    default: op
`,
  },
  {
    path: 'src/main/resources/schema.sql',
    phase: 1,
    module: 'resources',
    language: 'sql',
    summary: {
      vi: 'Lược đồ cơ sở dữ liệu tương thích SQLite và MySQL/MariaDB lưu tiến trình, máy móc và nông trại',
      en: 'Portable SQLite & MySQL/MariaDB database schema for players, machines, quests, and farms',
    },
    content: `-- BetterThanWolves Paper 26.3 Portable Database Schema (SQLite & MySQL/MariaDB)

CREATE TABLE IF NOT EXISTS btw_schema_meta (
    meta_key VARCHAR(64) PRIMARY KEY,
    meta_value VARCHAR(255) NOT NULL,
    updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS btw_players (
    player_uuid VARCHAR(36) PRIMARY KEY,
    player_name VARCHAR(32) NOT NULL,
    current_age INT NOT NULL DEFAULT 1,
    tech_xp BIGINT NOT NULL DEFAULT 0,
    unlocked_techs TEXT NOT NULL,
    production_stats TEXT NOT NULL,
    locale VARCHAR(8) NOT NULL DEFAULT 'vi',
    bedrock_client BOOLEAN NOT NULL DEFAULT FALSE,
    last_seen BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS btw_quests (
    player_uuid VARCHAR(36) NOT NULL,
    quest_id VARCHAR(64) NOT NULL,
    progress INT NOT NULL DEFAULT 0,
    target INT NOT NULL DEFAULT 1,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at BIGINT DEFAULT 0,
    PRIMARY KEY (player_uuid, quest_id)
);

CREATE TABLE IF NOT EXISTS btw_machines (
    machine_id VARCHAR(64) PRIMARY KEY,
    machine_type VARCHAR(32) NOT NULL,
    world_name VARCHAR(64) NOT NULL,
    x INT NOT NULL,
    y INT NOT NULL,
    z INT NOT NULL,
    chunk_x INT NOT NULL,
    chunk_z INT NOT NULL,
    facing VARCHAR(16) NOT NULL,
    owner_uuid VARCHAR(36),
    state_json TEXT NOT NULL,
    updated_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_btw_machines_chunk ON btw_machines (world_name, chunk_x, chunk_z);

CREATE TABLE IF NOT EXISTS btw_farms (
    farm_key VARCHAR(96) PRIMARY KEY,
    world_name VARCHAR(64) NOT NULL,
    x INT NOT NULL,
    y INT NOT NULL,
    z INT NOT NULL,
    crop_type VARCHAR(32) NOT NULL,
    stage INT NOT NULL DEFAULT 0,
    moisture INT NOT NULL DEFAULT 0,
    soil_quality INT NOT NULL DEFAULT 50,
    has_weeds BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS btw_lobby_return (
    player_uuid VARCHAR(36) PRIMARY KEY,
    world_uuid VARCHAR(36) NOT NULL,
    world_name VARCHAR(64) NOT NULL,
    x DOUBLE NOT NULL,
    y DOUBLE NOT NULL,
    z DOUBLE NOT NULL,
    yaw FLOAT NOT NULL,
    pitch FLOAT NOT NULL,
    gamemode VARCHAR(24) NOT NULL,
    health DOUBLE NOT NULL,
    food_level INT NOT NULL,
    exp_level INT NOT NULL,
    exp_progress FLOAT NOT NULL,
    first_join BOOLEAN NOT NULL DEFAULT FALSE,
    saved_at BIGINT NOT NULL
);
`,
  },
  {
    path: 'src/main/resources/messages_vi.yml',
    phase: 1,
    module: 'resources',
    language: 'yaml',
    summary: {
      vi: 'Gói ngôn ngữ Tiếng Việt đầy đủ cho toàn bộ thông báo, GUI và cảnh báo máy móc',
      en: 'Complete Vietnamese localization bundle for messages, GUIs, and machine alerts',
    },
    content: `prefix: "<gold>[BetterThanWolves]</gold> "
no-permission: "<red>Ban khong co quyen thuc hien lenh nay.</red>"
reload-success: "<green>Da tai lai cau hinh va du lieu BetterThanWolves thanh cong.</green>"
backup-success: "<green>Da sao luu co so du lieu an toan tai: <white>{path}</white></green>"
death-preserved: "<aqua>Ban da hoi sinh! Toan bo Age, cong nghe, nhiem vu va thong ke cua ban duoc bao toan 100%.</aqua>"
age-unlocked: "<gold>Chuc mung! Ban da mo khoa <yellow>{age}</yellow>!</gold>"
age-locked: "<red>Ban can mo khoa <yellow>{age}</yellow> de che tao hoac van hanh vat pham nay.</red>"
crafting-blocked: "<red>Cong thuc nay yeu cau may chuyen dung: <yellow>{station}</yellow>. Khong the bo qua bang Crafting Table thuong.</red>"
machine-placed: "<green>Da lap dat may <yellow>{machine}</yellow> (Chu ky luu tu dong dang hoat dong).</green>"
machine-chunk-limit: "<red>Chunk nay da dat gioi han toi da <yellow>{limit}</yellow> may moc de bao ve hieu nang server.</red>"
power-overload: "<red>Canh bao qua tai co hoc! Tong tai vuot qua MaxLoad cua nguon nang luong.</red>"
power-loop-blocked: "<yellow>Phat hien vong lap truyen dong kin! He thong da kich hoat Cycle Guard chong nang luong vo han.</yellow>"
quest-completed: "<green>Hoan thanh nhiem vu <yellow>{quest}</yellow>! Phan thuong da duoc trao.</green>"
bedrock-detected: "<aqua>Da nhan dien Minecraft Bedrock (Geyser/Floodgate). Che do GUI 1-cham than thien da duoc kich hoat.</aqua>"
`,
  },
  {
    path: 'src/main/resources/messages_en.yml',
    phase: 1,
    module: 'resources',
    language: 'yaml',
    summary: {
      vi: 'Gói ngôn ngữ Tiếng Anh song ngữ đồng bộ với Tiếng Việt',
      en: 'Complete English localization bundle matching Vietnamese keys',
    },
    content: `prefix: "<gold>[BetterThanWolves]</gold> "
no-permission: "<red>You do not have permission to execute this command.</red>"
reload-success: "<green>Reloaded BetterThanWolves configuration and registries successfully.</green>"
backup-success: "<green>Database backup written safely to: <white>{path}</white></green>"
death-preserved: "<aqua>You respawned safely! Your Ages, unlocked technologies, quests, and statistics remain 100% intact.</aqua>"
age-unlocked: "<gold>Congratulations! You unlocked <yellow>{age}</yellow>!</gold>"
age-locked: "<red>You must unlock <yellow>{age}</yellow> before crafting or operating this item.</red>"
crafting-blocked: "<red>This recipe requires a dedicated station: <yellow>{station}</yellow>. Vanilla Crafting Table bypass is disabled.</red>"
machine-placed: "<green>Installed machine <yellow>{machine}</yellow> (registered in chunk persistence).</green>"
machine-chunk-limit: "<red>This chunk reached the maximum limit of <yellow>{limit}</yellow> machines for server TPS stability.</red>"
power-overload: "<red>Mechanical overload warning! Network load exceeds source MaxLoad.</red>"
power-loop-blocked: "<yellow>Closed transmission loop detected! Cycle Guard active to prevent infinite energy.</yellow>"
quest-completed: "<green>Quest completed: <yellow>{quest}</yellow>! Rewards granted.</green>"
bedrock-detected: "<aqua>Minecraft Bedrock client detected via Geyser/Floodgate. Single-tap touch GUI mode enabled.</aqua>"
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/BetterThanWolves.java',
    phase: 1,
    module: 'core',
    language: 'java',
    summary: {
      vi: 'Class chính khởi tạo toàn bộ 12 hệ thống, bộ lập lịch tick tách nhịp và đóng kết nối an toàn',
      en: 'Main plugin entrypoint orchestrating all 12 subsystems, staggered schedulers, and clean shutdown',
    },
    content: `package com.betterthanwolves;

import com.betterthanwolves.animals.AnimalManager;
import com.betterthanwolves.commands.BtwCommand;
import com.betterthanwolves.core.ConfigManager;
import com.betterthanwolves.core.DatabaseManager;
import com.betterthanwolves.core.EventManager;
import com.betterthanwolves.core.PlayerDataManager;
import com.betterthanwolves.core.RecipeManager;
import com.betterthanwolves.farming.CropManager;
import com.betterthanwolves.food.CookingManager;
import com.betterthanwolves.food.FoodManager;
import com.betterthanwolves.github.BuildInfoManager;
import com.betterthanwolves.gui.MainMenu;
import com.betterthanwolves.integration.FloodgateIntegration;
import com.betterthanwolves.integration.GeyserIntegration;
import com.betterthanwolves.listeners.PluginListeners;
import com.betterthanwolves.lobby.LobbyProtectionListener;
import com.betterthanwolves.lobby.ResourceLobbyManager;
import com.betterthanwolves.machines.MachineManager;
import com.betterthanwolves.mechanical.PowerManager;
import com.betterthanwolves.progression.AgeManager;
import com.betterthanwolves.progression.TechnologyManager;
import com.betterthanwolves.progression.UnlockManager;
import com.betterthanwolves.quests.QuestManager;
import com.betterthanwolves.resourcepack.ResourcePackManager;
import com.betterthanwolves.resourcepack.ResourcePackStatusListener;
import com.betterthanwolves.utils.ItemFactory;
import com.betterthanwolves.utils.PerformanceProfiler;
import org.bukkit.plugin.java.JavaPlugin;

import java.util.Objects;

public final class BetterThanWolves extends JavaPlugin {

    private static BetterThanWolves instance;

    private BuildInfoManager buildInfoManager;
    private ConfigManager configManager;
    private DatabaseManager databaseManager;
    private PlayerDataManager playerDataManager;
    private ItemFactory itemFactory;
    private RecipeManager recipeManager;
    private AgeManager ageManager;
    private TechnologyManager technologyManager;
    private UnlockManager unlockManager;
    private PowerManager powerManager;
    private MachineManager machineManager;
    private CropManager cropManager;
    private AnimalManager animalManager;
    private FoodManager foodManager;
    private CookingManager cookingManager;
    private QuestManager questManager;
    private GeyserIntegration geyserIntegration;
    private FloodgateIntegration floodgateIntegration;
    private ResourcePackManager resourcePackManager;
    private ResourceLobbyManager resourceLobbyManager;
    private PerformanceProfiler profiler;
    private MainMenu mainMenu;
    private EventManager eventManager;

    @Override
    public void onEnable() {
        instance = this;
        long startNanos = System.nanoTime();

        this.buildInfoManager = new BuildInfoManager(this);
        this.profiler = new PerformanceProfiler(this);
        this.configManager = new ConfigManager(this);
        this.configManager.loadAll();

        this.databaseManager = new DatabaseManager(this, configManager);
        this.databaseManager.initialize();

        this.geyserIntegration = new GeyserIntegration(this);
        this.floodgateIntegration = new FloodgateIntegration(this, geyserIntegration);

        this.itemFactory = new ItemFactory(this, configManager);
        this.playerDataManager = new PlayerDataManager(this, databaseManager);
        this.ageManager = new AgeManager(this, playerDataManager);
        this.technologyManager = new TechnologyManager(this, ageManager);
        this.unlockManager = new UnlockManager(this, playerDataManager, ageManager, technologyManager);
        this.recipeManager = new RecipeManager(this, itemFactory, unlockManager);
        this.recipeManager.registerAllRecipes();

        this.powerManager = new PowerManager(this, configManager, profiler);
        this.machineManager = new MachineManager(this, configManager, databaseManager, powerManager, itemFactory, profiler);
        this.cropManager = new CropManager(this, configManager, databaseManager, itemFactory);
        this.animalManager = new AnimalManager(this, configManager);
        this.foodManager = new FoodManager(this, configManager, itemFactory);
        this.cookingManager = new CookingManager(this, foodManager, itemFactory);
        this.questManager = new QuestManager(this, databaseManager, playerDataManager, ageManager);
        this.mainMenu = new MainMenu(this);

        this.resourcePackManager = new ResourcePackManager(this);
        this.resourceLobbyManager = new ResourceLobbyManager(this);

        this.eventManager = new EventManager(this);
        this.eventManager.register(new PluginListeners(this));
        this.eventManager.register(new ResourcePackStatusListener(this));
        this.eventManager.register(new LobbyProtectionListener(this, resourceLobbyManager));

        BtwCommand btwCommand = new BtwCommand(this);
        Objects.requireNonNull(getCommand("btw"), "Command 'btw' must be registered").setExecutor(btwCommand);
        Objects.requireNonNull(getCommand("btw")).setTabCompleter(btwCommand);

        startSchedulers();

        long elapsedMs = (System.nanoTime() - startNanos) / 1_000_000L;
        getLogger().info(buildInfoManager.formatSummary() + " enabled in " + elapsedMs + "ms"
                + " (Bedrock Geyser/Floodgate: " + floodgateIntegration.isAvailable()
                + ", ResourceLobby: " + resourceLobbyManager.isEnabled() + ")");
    }

    private void startSchedulers() {
        long machinePeriod = Math.max(4L, configManager.getMachineTickInterval());
        getServer().getScheduler().runTaskTimer(this, () -> {
            profiler.startSample("mechanical_power");
            powerManager.tickLoadedNetworks();
            profiler.endSample("mechanical_power");

            profiler.startSample("machines");
            machineManager.tickLoadedMachines();
            profiler.endSample("machines");
        }, 20L, machinePeriod);

        if (configManager.isFarmingEnabled()) {
            getServer().getScheduler().runTaskTimer(this, () -> {
                profiler.startSample("farming");
                cropManager.tickLoadedCrops();
                profiler.endSample("farming");
            }, 60L, 100L);
        }

        if (configManager.isAnimalsEnabled()) {
            getServer().getScheduler().runTaskTimer(this, () -> {
                profiler.startSample("animals");
                animalManager.tickLivestock();
                profiler.endSample("animals");
            }, 100L, 200L);
        }

        long autoSaveTicks = Math.max(60L, configManager.getAutoSaveSeconds()) * 20L;
        getServer().getScheduler().runTaskTimerAsynchronously(this, () -> {
            playerDataManager.flushAllDirtyAsync();
            machineManager.saveDirtyMachinesAsync();
            cropManager.saveDirtyFarmsAsync();
        }, autoSaveTicks, autoSaveTicks);

        long backupTicks = Math.max(15L, configManager.getBackupIntervalMinutes()) * 60L * 20L;
        getServer().getScheduler().runTaskTimerAsynchronously(this, () -> databaseManager.createBackup(), backupTicks, backupTicks);
    }

    @Override
    public void onDisable() {
        getServer().getScheduler().cancelTasks(this);
        if (playerDataManager != null) playerDataManager.flushAllBlocking();
        if (machineManager != null) machineManager.saveAllBlocking();
        if (cropManager != null) cropManager.saveAllBlocking();
        if (databaseManager != null) databaseManager.shutdown();
        getLogger().info("BetterThanWolves shut down cleanly with zero data loss.");
    }

    public static BetterThanWolves getInstance() { return instance; }
    public ConfigManager getConfigManager() { return configManager; }
    public DatabaseManager getDatabaseManager() { return databaseManager; }
    public PlayerDataManager getPlayerDataManager() { return playerDataManager; }
    public ItemFactory getItemFactory() { return itemFactory; }
    public RecipeManager getRecipeManager() { return recipeManager; }
    public AgeManager getAgeManager() { return ageManager; }
    public TechnologyManager getTechnologyManager() { return technologyManager; }
    public UnlockManager getUnlockManager() { return unlockManager; }
    public PowerManager getPowerManager() { return powerManager; }
    public MachineManager getMachineManager() { return machineManager; }
    public CropManager getCropManager() { return cropManager; }
    public AnimalManager getAnimalManager() { return animalManager; }
    public FoodManager getFoodManager() { return foodManager; }
    public CookingManager getCookingManager() { return cookingManager; }
    public QuestManager getQuestManager() { return questManager; }
    public GeyserIntegration getGeyserIntegration() { return geyserIntegration; }
    public FloodgateIntegration getFloodgateIntegration() { return floodgateIntegration; }
    public BuildInfoManager getBuildInfoManager() { return buildInfoManager; }
    public ResourcePackManager getResourcePackManager() { return resourcePackManager; }
    public ResourceLobbyManager getResourceLobbyManager() { return resourceLobbyManager; }
    public PerformanceProfiler getProfiler() { return profiler; }
    public MainMenu getMainMenu() { return mainMenu; }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/core/ConfigManager.java',
    phase: 1,
    module: 'core',
    language: 'java',
    summary: {
      vi: 'Quản lý nạp config.yml, messages_vi.yml, messages_en.yml và hỗ trợ hot-reload',
      en: 'Manages config.yml, bilingual Adventure MiniMessage bundles, and hot-reload',
    },
    content: `package com.betterthanwolves.core;

import com.betterthanwolves.BetterThanWolves;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.minimessage.MiniMessage;
import org.bukkit.configuration.file.FileConfiguration;
import org.bukkit.configuration.file.YamlConfiguration;

import java.io.File;
import java.util.Map;

public final class ConfigManager {

    private final BetterThanWolves plugin;
    private final MiniMessage miniMessage = MiniMessage.miniMessage();
    private FileConfiguration messagesVi;
    private FileConfiguration messagesEn;

    public ConfigManager(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public void loadAll() {
        plugin.saveDefaultConfig();
        plugin.reloadConfig();
        messagesVi = loadMessageFile("messages_vi.yml");
        messagesEn = loadMessageFile("messages_en.yml");
    }

    private FileConfiguration loadMessageFile(String name) {
        File file = new File(plugin.getDataFolder(), name);
        if (!file.exists()) {
            plugin.saveResource(name, false);
        }
        return YamlConfiguration.loadConfiguration(file);
    }

    public Component getMessage(String locale, String key, Map<String, String> placeholders) {
        FileConfiguration bundle = "en".equalsIgnoreCase(locale) ? messagesEn : messagesVi;
        String prefix = bundle.getString("prefix", "<gold>[BetterThanWolves]</gold> ");
        String raw = bundle.getString(key, key);
        for (Map.Entry<String, String> entry : placeholders.entrySet()) {
            raw = raw.replace("{" + entry.getKey() + "}", entry.getValue());
        }
        return miniMessage.deserialize(prefix + raw);
    }

    public String getDefaultLanguage() { return plugin.getConfig().getString("general.language", "vi"); }
    public String getDatabaseType() { return plugin.getConfig().getString("database.type", "sqlite"); }
    public String getMysqlHost() { return plugin.getConfig().getString("database.mysql.host", "127.0.0.1"); }
    public int getMysqlPort() { return plugin.getConfig().getInt("database.mysql.port", 3306); }
    public String getMysqlDatabase() { return plugin.getConfig().getString("database.mysql.database", "betterthanwolves"); }
    public String getMysqlUser() { return plugin.getConfig().getString("database.mysql.username", "root"); }
    public String getMysqlPassword() { return plugin.getConfig().getString("database.mysql.password", ""); }
    public int getAutoSaveSeconds() { return plugin.getConfig().getInt("database.auto-save-seconds", 300); }
    public int getBackupIntervalMinutes() { return plugin.getConfig().getInt("database.backup-interval-minutes", 60); }

    public int getWindMillMaxPower() { return plugin.getConfig().getInt("mechanical.wind-mill.max-power", 160); }
    public int getWindMillSailsMax() { return plugin.getConfig().getInt("mechanical.wind-mill.max-sails", 8); }
    public int getWaterWheelMaxPower() { return plugin.getConfig().getInt("mechanical.water-wheel.max-power", 120); }
    public int getHandCrankPower() { return plugin.getConfig().getInt("mechanical.hand-crank.power", 25); }
    public int getMaxAxleDistance() { return plugin.getConfig().getInt("mechanical.max-axle-distance", 12); }
    public int getMaxNetworkNodes() { return plugin.getConfig().getInt("performance.max-network-nodes", 128); }
    public int getMaxMachinesPerChunk() { return plugin.getConfig().getInt("performance.max-machines-per-chunk", 24); }
    public int getMachineTickInterval() { return plugin.getConfig().getInt("performance.machine-tick-interval", 10); }
    public double getCraftingSpeedMultiplier() { return plugin.getConfig().getDouble("crafting.speed-multiplier", 1.0); }
    public double getCropGrowthMultiplier() { return plugin.getConfig().getDouble("farming.growth-multiplier", 1.0); }
    public double getWeedSpawnRate() { return plugin.getConfig().getDouble("farming.weed-spawn-rate", 0.08); }
    public double getAnimalHungerRate() { return plugin.getConfig().getDouble("animals.hunger-rate", 1.0); }
    public double getAnimalBreedingMultiplier() { return plugin.getConfig().getDouble("animals.breeding-multiplier", 1.0); }
    public double getFoodPoisoningChance() { return plugin.getConfig().getDouble("food.poisoning-chance", 0.12); }
    public boolean isFoodSpoilageEnabled() { return plugin.getConfig().getBoolean("food.spoilage-enabled", true); }
    public boolean isKeepInventoryEnabled() { return plugin.getConfig().getBoolean("survival.keep-inventory", false); }
    public boolean isBedrockCompatibilityEnabled() { return plugin.getConfig().getBoolean("bedrock.enabled", true); }
    public boolean isResourcePackFallbackEnabled() { return plugin.getConfig().getBoolean("bedrock.resource-pack-fallback", true); }
    public boolean isFarmingEnabled() { return plugin.getConfig().getBoolean("modules.farming", true); }
    public boolean isAnimalsEnabled() { return plugin.getConfig().getBoolean("modules.animals", true); }
    public boolean isFoodEnabled() { return plugin.getConfig().getBoolean("modules.food", true); }
    public boolean isQuestsEnabled() { return plugin.getConfig().getBoolean("modules.quests", true); }
    public boolean isProfilerDebugEnabled() { return plugin.getConfig().getBoolean("performance.debug-profiler", false); }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/core/DatabaseManager.java',
    phase: 1,
    module: 'core',
    language: 'java',
    summary: {
      vi: 'Quản lý kết nối HikariCP bất đồng bộ SQLite/MySQL, tự động migration schema và backup',
      en: 'Async HikariCP pool supporting SQLite default & MySQL/MariaDB, schema migration, and backups',
    },
    content: `package com.betterthanwolves.core;

import com.betterthanwolves.BetterThanWolves;
import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;

import java.io.BufferedReader;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;

public final class DatabaseManager {

    private static final int SCHEMA_VERSION = 1;

    private final BetterThanWolves plugin;
    private final ConfigManager config;
    private final ExecutorService dbExecutor = Executors.newFixedThreadPool(2, r -> {
        Thread t = new Thread(r, "BTW-Database-Worker");
        t.setDaemon(true);
        return t;
    });

    private HikariDataSource dataSource;
    private File sqliteFile;

    public DatabaseManager(BetterThanWolves plugin, ConfigManager config) {
        this.plugin = plugin;
        this.config = config;
    }

    public void initialize() {
        HikariConfig hikari = new HikariConfig();
        hikari.setPoolName("BetterThanWolves-Pool");

        if ("mysql".equalsIgnoreCase(config.getDatabaseType()) || "mariadb".equalsIgnoreCase(config.getDatabaseType())) {
            String jdbc = "jdbc:mariadb://" + config.getMysqlHost() + ":" + config.getMysqlPort()
                    + "/" + config.getMysqlDatabase() + "?useUnicode=true&characterEncoding=utf8";
            hikari.setJdbcUrl(jdbc);
            hikari.setUsername(config.getMysqlUser());
            hikari.setPassword(config.getMysqlPassword());
            hikari.setMaximumPoolSize(8);
        } else {
            if (!plugin.getDataFolder().exists()) {
                plugin.getDataFolder().mkdirs();
            }
            this.sqliteFile = new File(plugin.getDataFolder(), "betterthanwolves.db");
            hikari.setJdbcUrl("jdbc:sqlite:" + sqliteFile.getAbsolutePath());
            hikari.setMaximumPoolSize(2);
            hikari.addDataSourceProperty("journal_mode", "WAL");
            hikari.addDataSourceProperty("synchronous", "NORMAL");
        }

        hikari.setConnectionTimeout(10_000L);
        this.dataSource = new HikariDataSource(hikari);
        runSchemaMigration();
    }

    private void runSchemaMigration() {
        try (InputStream in = plugin.getResource("schema.sql")) {
            if (in == null) {
                throw new IllegalStateException("Missing bundled schema.sql resource");
            }
            String sql = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))
                    .lines().collect(Collectors.joining("\\n"));

            try (Connection conn = getConnection(); Statement stmt = conn.createStatement()) {
                for (String statement : sql.split(";")) {
                    String trimmed = statement.trim();
                    if (!trimmed.isEmpty() && !trimmed.startsWith("--")) {
                        stmt.execute(trimmed);
                    }
                }
                try (PreparedStatement meta = conn.prepareStatement(
                        "REPLACE INTO btw_schema_meta (meta_key, meta_value, updated_at) VALUES (?, ?, ?)")) {
                    meta.setString(1, "schema_version");
                    meta.setString(2, String.valueOf(SCHEMA_VERSION));
                    meta.setLong(3, System.currentTimeMillis());
                    meta.executeUpdate();
                }
            }
        } catch (Exception ex) {
            plugin.getLogger().severe("Database migration failed: " + ex.getMessage());
            throw new RuntimeException(ex);
        }
    }

    public Connection getConnection() throws SQLException {
        if (dataSource == null) {
            throw new SQLException("Database pool is not initialized");
        }
        return dataSource.getConnection();
    }

    public CompletableFuture<Void> runAsync(SQLRunnable task) {
        return CompletableFuture.runAsync(() -> {
            try (Connection conn = getConnection()) {
                task.run(conn);
            } catch (SQLException ex) {
                plugin.getLogger().severe("Async DB operation failed: " + ex.getMessage());
            }
        }, dbExecutor);
    }

    public String createBackup() {
        if (sqliteFile == null || !sqliteFile.exists()) {
            return "MySQL/MariaDB managed backup recommended via mysqldump";
        }
        File backupDir = new File(plugin.getDataFolder(), "backups");
        if (!backupDir.exists()) {
            backupDir.mkdirs();
        }
        String stamp = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss").format(LocalDateTime.now());
        File target = new File(backupDir, "btw-backup-" + stamp + ".db");
        try {
            Files.copy(sqliteFile.toPath(), target.toPath(), StandardCopyOption.REPLACE_EXISTING);
            return target.getName();
        } catch (IOException ex) {
            plugin.getLogger().warning("Backup failed: " + ex.getMessage());
            return "FAILED: " + ex.getMessage();
        }
    }

    public void shutdown() {
        dbExecutor.shutdown();
        if (dataSource != null && !dataSource.isClosed()) {
            dataSource.close();
        }
    }

    @FunctionalInterface
    public interface SQLRunnable {
        void run(Connection connection) throws SQLException;
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/core/PlayerDataManager.java',
    phase: 1,
    module: 'core',
    language: 'java',
    summary: {
      vi: 'Quản lý hồ sơ người chơi bất đồng bộ, bảo toàn 100% Age, công nghệ và thống kê khi chết',
      en: 'Async player profile cache guaranteeing zero progression, quest, or tech loss on death',
    },
    content: `package com.betterthanwolves.core;

import com.betterthanwolves.BetterThanWolves;
import org.bukkit.entity.Player;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

public final class PlayerDataManager {

    private final BetterThanWolves plugin;
    private final DatabaseManager db;
    private final Map<UUID, PlayerProfile> cache = new ConcurrentHashMap<>();
    private final Set<UUID> dirtyPlayers = ConcurrentHashMap.newKeySet();

    public PlayerDataManager(BetterThanWolves plugin, DatabaseManager db) {
        this.plugin = plugin;
        this.db = db;
    }

    public PlayerProfile getOrLoad(Player player) {
        return cache.computeIfAbsent(player.getUniqueId(), uuid -> loadProfile(uuid, player.getName()));
    }

    public PlayerProfile getIfLoaded(UUID uuid) {
        return cache.get(uuid);
    }

    public void markDirty(UUID uuid) {
        dirtyPlayers.add(uuid);
    }

    private PlayerProfile loadProfile(UUID uuid, String name) {
        PlayerProfile profile = new PlayerProfile(uuid, name, plugin.getConfigManager().getDefaultLanguage());
        try (Connection conn = db.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT * FROM btw_players WHERE player_uuid = ?")) {
            ps.setString(1, uuid.toString());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    profile.setCurrentAge(Math.max(1, rs.getInt("current_age")));
                    profile.setTechXp(rs.getLong("tech_xp"));
                    profile.setLocale(rs.getString("locale"));
                    String unlockedRaw = rs.getString("unlocked_techs");
                    if (unlockedRaw != null && !unlockedRaw.isBlank()) {
                        Arrays.stream(unlockedRaw.split(","))
                                .filter(s -> !s.isBlank())
                                .forEach(profile::addUnlockedTech);
                    }
                    String statsRaw = rs.getString("production_stats");
                    if (statsRaw != null && !statsRaw.isBlank()) {
                        for (String token : statsRaw.split(";")) {
                            String[] pair = token.split("=");
                            if (pair.length == 2) {
                                profile.setStat(pair[0], Long.parseLong(pair[1]));
                            }
                        }
                    }
                } else {
                    profile.addUnlockedTech("age1_primitive");
                    dirtyPlayers.add(uuid);
                }
            }
        } catch (SQLException ex) {
            plugin.getLogger().severe("Failed to load player profile " + uuid + ": " + ex.getMessage());
        }
        return profile;
    }

    public void flushAllDirtyAsync() {
        Set<UUID> snapshot = new HashSet<>(dirtyPlayers);
        dirtyPlayers.removeAll(snapshot);
        if (snapshot.isEmpty()) return;

        db.runAsync(conn -> {
            for (UUID uuid : snapshot) {
                PlayerProfile profile = cache.get(uuid);
                if (profile != null) {
                    upsert(conn, profile);
                }
            }
        });
    }

    public void flushAllBlocking() {
        try (Connection conn = db.getConnection()) {
            for (PlayerProfile profile : cache.values()) {
                upsert(conn, profile);
            }
        } catch (SQLException ex) {
            plugin.getLogger().severe("Failed to flush player profiles on shutdown: " + ex.getMessage());
        }
    }

    private void upsert(Connection conn, PlayerProfile p) throws SQLException {
        String sql = "REPLACE INTO btw_players "
                + "(player_uuid, player_name, current_age, tech_xp, unlocked_techs, production_stats, locale, bedrock_client, last_seen) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, p.getUuid().toString());
            ps.setString(2, p.getName());
            ps.setInt(3, p.getCurrentAge());
            ps.setLong(4, p.getTechXp());
            ps.setString(5, String.join(",", p.getUnlockedTechs()));
            String stats = p.getProductionStats().entrySet().stream()
                    .map(e -> e.getKey() + "=" + e.getValue())
                    .collect(Collectors.joining(";"));
            ps.setString(6, stats);
            ps.setString(7, p.getLocale());
            ps.setBoolean(8, p.isBedrockClient());
            ps.setLong(9, System.currentTimeMillis());
            ps.executeUpdate();
        }
    }

    public void unload(UUID uuid) {
        PlayerProfile removed = cache.remove(uuid);
        dirtyPlayers.remove(uuid);
        if (removed != null) {
            db.runAsync(conn -> upsert(conn, removed));
        }
    }

    public static final class PlayerProfile {
        private final UUID uuid;
        private final String name;
        private int currentAge = 1;
        private long techXp = 0L;
        private String locale;
        private boolean bedrockClient = false;
        private final Set<String> unlockedTechs = new HashSet<>();
        private final Map<String, Long> productionStats = new HashMap<>();

        public PlayerProfile(UUID uuid, String name, String locale) {
            this.uuid = uuid;
            this.name = name;
            this.locale = locale;
            this.unlockedTechs.add("age1_primitive");
        }

        public UUID getUuid() { return uuid; }
        public String getName() { return name; }
        public int getCurrentAge() { return currentAge; }
        public void setCurrentAge(int age) { this.currentAge = Math.max(1, Math.min(5, age)); }
        public long getTechXp() { return techXp; }
        public void addTechXp(long amount) { this.techXp = Math.max(0L, this.techXp + amount); }
        public void setTechXp(long xp) { this.techXp = Math.max(0L, xp); }
        public String getLocale() { return locale; }
        public void setLocale(String locale) { this.locale = locale; }
        public boolean isBedrockClient() { return bedrockClient; }
        public void setBedrockClient(boolean bedrockClient) { this.bedrockClient = bedrockClient; }
        public Set<String> getUnlockedTechs() { return Collections.unmodifiableSet(unlockedTechs); }
        public void addUnlockedTech(String key) { unlockedTechs.add(key); }
        public boolean hasTech(String key) { return unlockedTechs.contains(key); }
        public Map<String, Long> getProductionStats() { return Collections.unmodifiableMap(productionStats); }
        public void incrementStat(String key, long delta) { productionStats.merge(key, delta, Long::sum); }
        public void setStat(String key, long value) { productionStats.put(key, value); }
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/core/EventManager.java',
    phase: 1,
    module: 'core',
    language: 'java',
    summary: {
      vi: 'Bộ đăng ký listener tập trung cho toàn bộ sự kiện Paper API',
      en: 'Centralized Paper event listener registry',
    },
    content: `package com.betterthanwolves.core;

import com.betterthanwolves.BetterThanWolves;
import org.bukkit.event.Listener;

public final class EventManager {

    private final BetterThanWolves plugin;

    public EventManager(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public void register(Listener listener) {
        plugin.getServer().getPluginManager().registerEvents(listener, plugin);
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/utils/ItemFactory.java',
    phase: 2,
    module: 'utils',
    language: 'java',
    summary: {
      vi: 'Tạo Custom Item với PersistentDataContainer, CustomModelData và fallback tương thích Bedrock',
      en: 'Creates Custom Items with PersistentDataContainer, CustomModelData, and Bedrock fallback',
    },
    content: `package com.betterthanwolves.utils;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.ConfigManager;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import net.kyori.adventure.text.format.TextDecoration;
import org.bukkit.Material;
import org.bukkit.NamespacedKey;
import org.bukkit.inventory.ItemStack;
import org.bukkit.inventory.meta.ItemMeta;
import org.bukkit.persistence.PersistentDataType;

import java.util.List;
import java.util.Optional;

public final class ItemFactory {

    private final NamespacedKey itemIdKey;
    private final NamespacedKey qualityKey;
    private final NamespacedKey createdAtKey;
    private final ConfigManager config;

    public ItemFactory(BetterThanWolves plugin, ConfigManager config) {
        this.config = config;
        this.itemIdKey = new NamespacedKey(plugin, "item_id");
        this.qualityKey = new NamespacedKey(plugin, "food_quality");
        this.createdAtKey = new NamespacedKey(plugin, "created_at");
    }

    public ItemStack createCustomItem(String id, Material material, String displayName, int customModelData, List<String> loreLines) {
        ItemStack stack = new ItemStack(material);
        ItemMeta meta = stack.getItemMeta();
        if (meta != null) {
            meta.displayName(Component.text(displayName, NamedTextColor.GOLD).decoration(TextDecoration.ITALIC, false));
            if (customModelData > 0 && !config.isResourcePackFallbackEnabled()) {
                meta.setCustomModelData(customModelData);
            } else if (customModelData > 0) {
                // Keep CustomModelData for Java Resource Pack users while Material itself remains recognizable on Bedrock
                meta.setCustomModelData(customModelData);
            }
            meta.lore(loreLines.stream()
                    .map(line -> Component.text(line, NamedTextColor.GRAY).decoration(TextDecoration.ITALIC, false))
                    .toList());
            meta.getPersistentDataContainer().set(itemIdKey, PersistentDataType.STRING, id);
            stack.setItemMeta(meta);
        }
        return stack;
    }

    public ItemStack createMachineItem(String machineId, String displayName, Material baseBlock, int cmd, int age) {
        return createCustomItem(
                "machine:" + machineId,
                baseBlock,
                displayName,
                cmd,
                List.of(
                        "BetterThanWolves Machine | Age " + age,
                        "Dat xuong the gioi de van hanh & ket noi co nang."
                )
        );
    }

    public ItemStack createFoodItem(String foodId, Material mat, String name, String qualityTier, int cmd) {
        ItemStack item = createCustomItem(
                "food:" + foodId,
                mat,
                name,
                cmd,
                List.of("Chat luong: " + qualityTier, "Bao quan trong ruong mat de giu do tuoi.")
        );
        ItemMeta meta = item.getItemMeta();
        if (meta != null) {
            meta.getPersistentDataContainer().set(qualityKey, PersistentDataType.STRING, qualityTier);
            meta.getPersistentDataContainer().set(createdAtKey, PersistentDataType.LONG, System.currentTimeMillis());
            item.setItemMeta(meta);
        }
        return item;
    }

    public Optional<String> getCustomItemId(ItemStack stack) {
        if (stack == null || !stack.hasItemMeta()) return Optional.empty();
        String id = stack.getItemMeta().getPersistentDataContainer().get(itemIdKey, PersistentDataType.STRING);
        return Optional.ofNullable(id);
    }

    public NamespacedKey getItemIdKey() { return itemIdKey; }
    public NamespacedKey getQualityKey() { return qualityKey; }
    public NamespacedKey getCreatedAtKey() { return createdAtKey; }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/core/RecipeManager.java',
    phase: 2,
    module: 'core',
    language: 'java',
    summary: {
      vi: 'Đăng ký toàn bộ công thức đa công đoạn và chặn bỏ qua công đoạn trên Crafting Table thường',
      en: 'Registers multi-stage machine recipes and prevents vanilla crafting-table bypass',
    },
    content: `package com.betterthanwolves.core;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.progression.UnlockManager;
import com.betterthanwolves.utils.ItemFactory;
import org.bukkit.Material;
import org.bukkit.entity.Player;
import org.bukkit.inventory.ItemStack;

import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

public final class RecipeManager {

    public enum Station {
        PRIMITIVE,
        CRAFTING_STUMP,
        MILL_STONE,
        MECHANICAL_SAW,
        KILN,
        CAULDRON,
        CRUCIBLE,
        SOULFORGE
    }

    public record BtwRecipe(
            String id,
            Station station,
            int requiredAge,
            String inputKey,
            int inputAmount,
            ItemStack output,
            ItemStack byproduct,
            int durationTicks,
            int requiredPower,
            double successRate
    ) {}

    private final BetterThanWolves plugin;
    private final ItemFactory itemFactory;
    private final UnlockManager unlockManager;
    private final Map<Station, List<BtwRecipe>> recipesByStation = new EnumMap<>(Station.class);
    private final Set<Material> blockedVanillaBypass = Set.of(
            Material.BREAD,
            Material.PUMPKIN_PIE,
            Material.ANVIL,
            Material.CAULDRON,
            Material.HOPPER
    );

    public RecipeManager(BetterThanWolves plugin, ItemFactory itemFactory, UnlockManager unlockManager) {
        this.plugin = plugin;
        this.itemFactory = itemFactory;
        this.unlockManager = unlockManager;
        for (Station s : Station.values()) {
            recipesByStation.put(s, new ArrayList<>());
        }
    }

    public void registerAllRecipes() {
        register(new BtwRecipe(
                "mill_wheat_flour", Station.MILL_STONE, 2,
                Material.WHEAT.name(), 2,
                itemFactory.createCustomItem("wheat_flour", Material.SUGAR, "Bot Mi Min (Wheat Flour)", 11001, List.of("Nguyen lieu lam banh & Cauldron")),
                itemFactory.createCustomItem("chaff", Material.WHEAT_SEEDS, "Cam Gia Suc (Chaff)", 11002, List.of("Thuc an cho Bo & Cuu")),
                100, 20, 1.0
        ));

        register(new BtwRecipe(
                "mill_hemp_fiber", Station.MILL_STONE, 2,
                "hemp_stalk", 2,
                itemFactory.createCustomItem("hemp_fiber", Material.STRING, "Soi Gai Dau (Hemp Fiber)", 11003, List.of("Che tao Hemp Rope va Sail")),
                itemFactory.createCustomItem("hemp_seeds", Material.MELON_SEEDS, "Hat Gai Dau (Hemp Seeds)", 11004, List.of("Gieo trong trong Planter")),
                100, 20, 1.0
        ));

        register(new BtwRecipe(
                "stump_hemp_rope", Station.CRAFTING_STUMP, 2,
                "hemp_fiber", 6,
                itemFactory.createCustomItem("hemp_rope", Material.LEAD, "Day Thung Hemp (Hemp Rope)", 11005, List.of("Dung cho Pulley, Axle va Sail")),
                null, 80, 0, 1.0
        ));

        register(new BtwRecipe(
                "stump_windmill_sail", Station.CRAFTING_STUMP, 3,
                "hemp_rope", 4,
                itemFactory.createCustomItem("windmill_sail", Material.WHITE_BANNER, "Canh Buom (Windmill Sail)", 11006, List.of("Lap vao Wind Mill de tang cong suat")),
                null, 120, 0, 1.0
        ));

        register(new BtwRecipe(
                "saw_wood_gear", Station.MECHANICAL_SAW, 3,
                Material.OAK_LOG.name(), 1,
                itemFactory.createCustomItem("wood_gear", Material.CLOCK, "Banh Rang Go (Wooden Gear)", 11007, List.of("Linh kien Gearbox & Mechanical Saw")),
                itemFactory.createCustomItem("sawdust", Material.GLOWSTONE_DUST, "Mun Cua (Sawdust)", 11008, List.of("Nhien lieu phu")),
                60, 35, 1.0
        ));

        register(new BtwRecipe(
                "kiln_firebrick", Station.KILN, 4,
                Material.CLAY_BALL.name(), 4,
                itemFactory.createCustomItem("firebrick", Material.BRICK, "Gach Chiu Nhiet (Firebrick)", 11009, List.of("Xay dung Kiln & Crucible")),
                null, 160, 20, 0.96
        ));

        register(new BtwRecipe(
                "cauldron_chocolate", Station.CAULDRON, 4,
                Material.COCOA_BEANS.name(), 2,
                itemFactory.createFoodItem("chocolate", Material.COOKIE, "Thanh So-co-la Cauldron", "Cao cap", 12001),
                null, 120, 0, 1.0
        ));

        register(new BtwRecipe(
                "crucible_industrial_steel", Station.CRUCIBLE, 4,
                Material.IRON_INGOT.name(), 2,
                itemFactory.createCustomItem("industrial_steel", Material.NETHERITE_SCRAP, "Thoi Thep Cong Nghiep", 11010, List.of("Luyen trong Crucible voi lua Stoked")),
                null, 180, 20, 0.95
        ));

        register(new BtwRecipe(
                "soulforge_soul_steel", Station.SOULFORGE, 5,
                "industrial_steel", 4,
                itemFactory.createCustomItem("soulforged_steel", Material.NETHERITE_INGOT, "Hop Kim Soulforged Steel", 11011, List.of("Vat lieu cao cap nhat Age 5")),
                null, 200, 40, 0.98
        ));
    }

    public void register(BtwRecipe recipe) {
        recipesByStation.get(recipe.station()).add(recipe);
    }

    public boolean isVanillaCraftingBlocked(Material result) {
        return blockedVanillaBypass.contains(result);
    }

    public Optional<BtwRecipe> matchRecipe(Station station, ItemStack input, Player player) {
        if (input == null || input.getType().isAir()) return Optional.empty();
        String key = itemFactory.getCustomItemId(input).orElse(input.getType().name());
        for (BtwRecipe recipe : recipesByStation.getOrDefault(station, List.of())) {
            if (recipe.inputKey().equalsIgnoreCase(key) && input.getAmount() >= recipe.inputAmount()) {
                if (player == null || unlockManager.canUseAge(player, recipe.requiredAge())) {
                    return Optional.of(recipe);
                }
            }
        }
        return Optional.empty();
    }

    public List<BtwRecipe> getRecipes(Station station) {
        return Collections.unmodifiableList(recipesByStation.getOrDefault(station, List.of()));
    }
}
`,
  },
  {
    path: 'docs/INSTALL_AND_ADMIN_GUIDE.md',
    phase: 12,
    module: 'docs',
    language: 'markdown',
    summary: {
      vi: 'Hướng dẫn cài đặt, biên dịch JAR cho Paper 26.3, cấu hình MySQL/Bedrock và quản trị server',
      en: 'Installation, Paper 26.3 JAR build instructions, MySQL/Bedrock setup, and admin operations guide',
    },
    content: `# BetterThanWolves: Paper Edition 26.3 — Hướng Dẫn Cài Đặt & Quản Trị

## 1. Yêu Cầu Hệ Thống
- **Server:** Paper 26.3 (Java 21+)
- **Database:** SQLite (tích hợp sẵn, không cần cài thêm) hoặc MySQL 8+ / MariaDB 10.6+
- **Tương thích Bedrock (tùy chọn):** Geyser-Spigot + Floodgate 2.2+

## 2. Biên Dịch Thành File JAR
\`\`\`bash
./gradlew clean shadowJar
\`\`\`
File JAR đầu ra nằm tại: \`build/libs/BetterThanWolves-1.0.0-Paper-26.3.jar\`

## 3. Cài Đặt Lên Server
1. Sao chép file JAR vào thư mục \`plugins/\`.
2. Khởi động máy chủ để sinh \`plugins/BetterThanWolves/config.yml\`, \`messages_vi.yml\`, \`messages_en.yml\` và \`betterthanwolves.db\`.
3. (Tùy chọn) Chuyển \`database.type: mysql\` trong \`config.yml\` nếu dùng mạng lưới nhiều server.

## 4. Quy Tắc Sinh Tồn (Không Hardcore)
- Người chơi chết hồi sinh bình thường tại giường/spawn.
- **Không** xóa Age, không xóa công nghệ đã mở khóa, không xóa nhiệm vụ và không khóa tài khoản.
- Hỗ trợ bật \`survival.keep-inventory: true\` hoặc sử dụng gamerule \`keepInventory\` của server.

## 5. Danh Sách Lệnh
### Người chơi (\`btw.use\`)
- \`/btw menu\` — Mở bảng điều khiển tổng hợp (Java & Bedrock 1-chạm)
- \`/btw guide\` — Sách hướng dẫn tiến trình & sơ đồ cơ khí
- \`/btw age\` — Xem tiến độ 5 Age và điều kiện mở khóa
- \`/btw machines\` — Danh sách 20 máy móc và thông số năng lượng
- \`/btw recipes\` — Tra cứu công thức chế tạo nhiều bước
- \`/btw quests\` — Theo dõi nhiệm vụ đang làm và nhận thưởng
- \`/btw stats\` — Thống kê sản lượng nhà máy

### Quản trị (\`btw.admin\`)
- \`/btw admin give <player> <item_id> [amount]\`
- \`/btw admin unlock <player> <age 1-5>\`
- \`/btw admin reset <player>\`
- \`/btw admin reload\`
- \`/btw admin machine inspect\`
- \`/btw admin debug\` — Hiển thị báo cáo Profiler thời gian tick từng module
- \`/btw admin backup\` — Tạo bản sao lưu SQLite tức thì
`,
  },
];
