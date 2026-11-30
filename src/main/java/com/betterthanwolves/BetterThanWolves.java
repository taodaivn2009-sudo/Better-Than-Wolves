package com.betterthanwolves;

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
