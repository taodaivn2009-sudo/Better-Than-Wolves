package com.betterthanwolves.core;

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
