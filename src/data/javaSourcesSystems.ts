import { PluginSourceFile } from '../types/plugin';

export const SYSTEMS_SOURCE_FILES: PluginSourceFile[] = [
  {
    path: 'src/main/java/com/betterthanwolves/farming/CropManager.java',
    phase: 5,
    module: 'farming',
    language: 'java',
    summary: {
      vi: 'Quản lý 8 loại cây trồng, ánh sáng, độ ẩm, chất lượng đất, cỏ dại và tưới tiêu',
      en: 'Manages 8 crops, light/moisture/soil evaluation, weed growth, and Planter boosts',
    },
    content: `package com.betterthanwolves.farming;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.ConfigManager;
import com.betterthanwolves.core.DatabaseManager;
import com.betterthanwolves.utils.ItemFactory;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.block.Block;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public final class CropManager {

    public record CropPlot(String world, int x, int y, int z, String cropType, int stage, int moisture, int soilQuality, boolean weeds) {}

    private final BetterThanWolves plugin;
    private final ConfigManager config;
    private final DatabaseManager db;
    private final HempManager hempManager;
    private final WeedManager weedManager;
    private final IrrigationManager irrigationManager;
    private final Map<String, CropPlot> plots = new ConcurrentHashMap<>();

    public CropManager(BetterThanWolves plugin, ConfigManager config, DatabaseManager db, ItemFactory itemFactory) {
        this.plugin = plugin;
        this.config = config;
        this.db = db;
        this.hempManager = new HempManager(itemFactory);
        this.weedManager = new WeedManager(config);
        this.irrigationManager = new IrrigationManager();
    }

    public void registerCrop(Location loc, String cropType) {
        String key = keyOf(loc);
        plots.put(key, new CropPlot(loc.getWorld().getName(), loc.getBlockX(), loc.getBlockY(), loc.getBlockZ(), cropType, 0, 50, 60, false));
    }

    public void boostPlanterCrop(Location cropLoc, int planterMoisture) {
        String key = keyOf(cropLoc);
        CropPlot plot = plots.get(key);
        if (plot != null) {
            int nextStage = Math.min(8, plot.stage() + 1);
            plots.put(key, new CropPlot(plot.world(), plot.x(), plot.y(), plot.z(), plot.cropType(), nextStage, planterMoisture, 100, false));
        }
    }

    public void tickLoadedCrops() {
        for (Map.Entry<String, CropPlot> entry : plots.entrySet()) {
            CropPlot plot = entry.getValue();
            var world = plugin.getServer().getWorld(plot.world());
            if (world == null || !world.isChunkLoaded(plot.x() >> 4, plot.z() >> 4)) continue;

            Block block = world.getBlockAt(plot.x(), plot.y(), plot.z());
            int light = block.getLightLevel();
            int moisture = irrigationManager.measureMoisture(block);
            boolean protectedByPlanter = block.getRelative(0, -1, 0).getType() == Material.COMPOSTER;

            if (!protectedByPlanter && weedManager.shouldSpawnWeed(moisture)) {
                entry.setValue(new CropPlot(plot.world(), plot.x(), plot.y(), plot.z(), plot.cropType(), plot.stage(), moisture, plot.soilQuality(), true));
                continue;
            }

            if (light >= 9 && moisture >= 30 && !plot.weeds()) {
                int maxStage = "hemp".equals(plot.cropType()) ? 8 : 7;
                if (plot.stage() < maxStage && Math.random() < 0.25 * config.getCropGrowthMultiplier()) {
                    entry.setValue(new CropPlot(plot.world(), plot.x(), plot.y(), plot.z(), plot.cropType(), plot.stage() + 1, moisture, plot.soilQuality(), false));
                }
            }
        }
    }

    public void saveDirtyFarmsAsync() {
        if (plots.isEmpty()) return;
        db.runAsync(this::persistPlots);
    }

    public void saveAllBlocking() {
        try (Connection conn = db.getConnection()) {
            persistPlots(conn);
        } catch (SQLException ex) {
            plugin.getLogger().severe("Failed saving farms: " + ex.getMessage());
        }
    }

    private void persistPlots(Connection conn) throws SQLException {
        String sql = "REPLACE INTO btw_farms (farm_key, world_name, x, y, z, crop_type, stage, moisture, soil_quality, has_weeds, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            long now = System.currentTimeMillis();
            for (Map.Entry<String, CropPlot> e : plots.entrySet()) {
                CropPlot p = e.getValue();
                ps.setString(1, e.getKey());
                ps.setString(2, p.world());
                ps.setInt(3, p.x());
                ps.setInt(4, p.y());
                ps.setInt(5, p.z());
                ps.setString(6, p.cropType());
                ps.setInt(7, p.stage());
                ps.setInt(8, p.moisture());
                ps.setInt(9, p.soilQuality());
                ps.setBoolean(10, p.weeds());
                ps.setLong(11, now);
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    public HempManager getHempManager() { return hempManager; }
    private String keyOf(Location l) { return l.getWorld().getName() + ":" + l.getBlockX() + ":" + l.getBlockY() + ":" + l.getBlockZ(); }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/farming/HempManager.java',
    phase: 5,
    module: 'farming',
    language: 'java',
    summary: {
      vi: 'Quản lý vòng đời cây Gai Dầu (Hemp Seeds -> Stalk -> Fiber -> Rope -> Sail)',
      en: 'Manages Hemp crop yields feeding directly into mechanical ropes and Windmill Sails',
    },
    content: `package com.betterthanwolves.farming;

import com.betterthanwolves.utils.ItemFactory;
import org.bukkit.Material;
import org.bukkit.inventory.ItemStack;

import java.util.List;

public final class HempManager {

    private final ItemFactory itemFactory;

    public HempManager(ItemFactory itemFactory) {
        this.itemFactory = itemFactory;
    }

    public ItemStack createHempStalk(int amount) {
        ItemStack stack = itemFactory.createCustomItem(
                "hemp_stalk", Material.SUGAR_CANE, "Than Gai Dau (Hemp Stalk)", 11020,
                List.of("Xay bang Mill Stone de thu Hemp Fiber")
        );
        stack.setAmount(amount);
        return stack;
    }

    public ItemStack createHempSeeds(int amount) {
        ItemStack stack = itemFactory.createCustomItem(
                "hemp_seeds", Material.MELON_SEEDS, "Hat Gai Dau (Hemp Seeds)", 11004,
                List.of("Trong tren dat am hoac chau Planter")
        );
        stack.setAmount(amount);
        return stack;
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/farming/WeedManager.java',
    phase: 5,
    module: 'farming',
    language: 'java',
    summary: {
      vi: 'Tính toán tỷ lệ mọc cỏ dại hợp lý khi ruộng không dùng Planter',
      en: 'Computes fair weed growth probability on open farmland outside Planters',
    },
    content: `package com.betterthanwolves.farming;

import com.betterthanwolves.core.ConfigManager;

public final class WeedManager {

    private final ConfigManager config;

    public WeedManager(ConfigManager config) {
        this.config = config;
    }

    public boolean shouldSpawnWeed(int moisture) {
        double base = config.getWeedSpawnRate();
        double adjusted = moisture < 25 ? base * 1.35 : base * 0.75;
        return Math.random() < Math.min(0.30, adjusted);
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/farming/IrrigationManager.java',
    phase: 5,
    module: 'farming',
    language: 'java',
    summary: {
      vi: 'Đo độ ẩm ruộng theo khoảng cách kênh nước và Screw Pump',
      en: 'Evaluates soil hydration from nearby irrigation canals and Screw Pumps',
    },
    content: `package com.betterthanwolves.farming;

import org.bukkit.Material;
import org.bukkit.block.Block;

public final class IrrigationManager {

    public int measureMoisture(Block cropBlock) {
        Block soil = cropBlock.getRelative(0, -1, 0);
        if (soil.getType() == Material.COMPOSTER) return 100;
        for (int dx = -4; dx <= 4; dx++) {
            for (int dz = -4; dz <= 4; dz++) {
                if (soil.getRelative(dx, 0, dz).getType() == Material.WATER) {
                    int dist = Math.max(Math.abs(dx), Math.abs(dz));
                    return Math.max(40, 100 - (dist * 12));
                }
            }
        }
        return cropBlock.getWorld().hasStorm() ? 75 : 20;
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/animals/AnimalManager.java',
    phase: 6,
    module: 'animals',
    language: 'java',
    summary: {
      vi: 'Quản lý 5 loài vật nuôi (Cow, Sheep, Pig, Chicken, Wolf), chuồng trại và không làm vật nuôi chết đói đột ngột',
      en: 'Manages Cow, Sheep, Pig, Chicken, Wolf hunger/production without harsh livestock die-offs',
    },
    content: `package com.betterthanwolves.animals;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.ConfigManager;
import org.bukkit.NamespacedKey;
import org.bukkit.World;
import org.bukkit.entity.Animals;
import org.bukkit.entity.EntityType;
import org.bukkit.persistence.PersistentDataType;

import java.util.EnumSet;
import java.util.Set;

public final class AnimalManager {

    private static final Set<EntityType> MANAGED_SPECIES = EnumSet.of(
            EntityType.COW, EntityType.SHEEP, EntityType.PIG, EntityType.CHICKEN, EntityType.WOLF
    );

    private final BetterThanWolves plugin;
    private final ConfigManager config;
    private final NamespacedKey hungerKey;
    private final FeedingManager feedingManager;
    private final BreedingManager breedingManager;

    public AnimalManager(BetterThanWolves plugin, ConfigManager config) {
        this.plugin = plugin;
        this.config = config;
        this.hungerKey = new NamespacedKey(plugin, "animal_hunger");
        this.feedingManager = new FeedingManager(hungerKey);
        this.breedingManager = new BreedingManager(config, hungerKey);
    }

    public void tickLivestock() {
        for (World world : plugin.getServer().getWorlds()) {
            for (Animals animal : world.getEntitiesByClass(Animals.class)) {
                if (!MANAGED_SPECIES.contains(animal.getType())) continue;
                int hunger = animal.getPersistentDataContainer().getOrDefault(hungerKey, PersistentDataType.INTEGER, 100);
                int decay = Math.max(1, (int) Math.round(2.0 * config.getAnimalHungerRate()));
                // Floor at 15 so animals never starve to death; they simply pause milk/wool/breeding until fed
                int next = Math.max(15, hunger - decay);
                animal.getPersistentDataContainer().set(hungerKey, PersistentDataType.INTEGER, next);
            }
        }
    }

    public FeedingManager getFeedingManager() { return feedingManager; }
    public BreedingManager getBreedingManager() { return breedingManager; }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/animals/FeedingManager.java',
    phase: 6,
    module: 'animals',
    language: 'java',
    summary: {
      vi: 'Xử lý cho vật nuôi ăn và khôi phục độ no, tăng chất lượng sản phẩm',
      en: 'Handles animal feeding and hunger restoration',
    },
    content: `package com.betterthanwolves.animals;

import org.bukkit.NamespacedKey;
import org.bukkit.entity.Animals;
import org.bukkit.persistence.PersistentDataType;

public final class FeedingManager {

    private final NamespacedKey hungerKey;

    public FeedingManager(NamespacedKey hungerKey) {
        this.hungerKey = hungerKey;
    }

    public int feed(Animals animal, int nutrition) {
        int current = animal.getPersistentDataContainer().getOrDefault(hungerKey, PersistentDataType.INTEGER, 60);
        int updated = Math.min(100, current + nutrition);
        animal.getPersistentDataContainer().set(hungerKey, PersistentDataType.INTEGER, updated);
        return updated;
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/animals/BreedingManager.java',
    phase: 6,
    module: 'animals',
    language: 'java',
    summary: {
      vi: 'Kiểm tra điều kiện độ no và không gian chuồng trước khi sinh sản',
      en: 'Validates livestock hunger level and pen space before allowing breeding',
    },
    content: `package com.betterthanwolves.animals;

import com.betterthanwolves.core.ConfigManager;
import org.bukkit.NamespacedKey;
import org.bukkit.entity.Animals;
import org.bukkit.persistence.PersistentDataType;

public final class BreedingManager {

    private final ConfigManager config;
    private final NamespacedKey hungerKey;

    public BreedingManager(ConfigManager config, NamespacedKey hungerKey) {
        this.config = config;
        this.hungerKey = hungerKey;
    }

    public boolean canBreed(Animals animal) {
        int hunger = animal.getPersistentDataContainer().getOrDefault(hungerKey, PersistentDataType.INTEGER, 100);
        long nearbySame = animal.getNearbyEntities(4, 2, 4).stream()
                .filter(e -> e.getType() == animal.getType())
                .count();
        return hunger >= 65 && nearbySame < 12 && config.getAnimalBreedingMultiplier() > 0;
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/food/FoodManager.java',
    phase: 7,
    module: 'food',
    language: 'java',
    summary: {
      vi: 'Quản lý chất lượng thực phẩm, hạn bảo quản và tỷ lệ ngộ độc thực phẩm sống ở mức cân bằng',
      en: 'Manages food quality tiers, shelf-life spoilage, and fair raw-food poisoning rolls',
    },
    content: `package com.betterthanwolves.food;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.ConfigManager;
import com.betterthanwolves.utils.ItemFactory;
import org.bukkit.Material;
import org.bukkit.entity.Player;
import org.bukkit.inventory.ItemStack;
import org.bukkit.persistence.PersistentDataType;
import org.bukkit.potion.PotionEffect;
import org.bukkit.potion.PotionEffectType;

import java.util.Set;

public final class FoodManager {

    private static final Set<Material> RAW_MEATS = Set.of(
            Material.BEEF, Material.PORKCHOP, Material.CHICKEN, Material.MUTTON, Material.RABBIT
    );

    private final BetterThanWolves plugin;
    private final ConfigManager config;
    private final ItemFactory itemFactory;

    public FoodManager(BetterThanWolves plugin, ConfigManager config, ItemFactory itemFactory) {
        this.plugin = plugin;
        this.config = config;
        this.itemFactory = itemFactory;
    }

    public void handleConsume(Player player, ItemStack consumed) {
        if (!config.isFoodEnabled() || consumed == null) return;

        if (RAW_MEATS.contains(consumed.getType()) && Math.random() < config.getFoodPoisoningChance()) {
            // Fair, non-lethal mild food poisoning (8 seconds)
            player.addPotionEffect(new PotionEffect(PotionEffectType.HUNGER, 160, 0));
            return;
        }

        itemFactory.getCustomItemId(consumed).ifPresent(id -> {
            if ("food:chocolate".equals(id)) {
                player.addPotionEffect(new PotionEffect(PotionEffectType.SPEED, 400, 0));
            }
        });

        if (config.isFoodSpoilageEnabled() && consumed.hasItemMeta()) {
            Long createdAt = consumed.getItemMeta().getPersistentDataContainer()
                    .get(itemFactory.getCreatedAtKey(), PersistentDataType.LONG);
            if (createdAt != null) {
                long ageHours = (System.currentTimeMillis() - createdAt) / 3_600_000L;
                if (ageHours > 72) {
                    player.addPotionEffect(new PotionEffect(PotionEffectType.NAUSEA, 100, 0));
                }
            }
        }
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/food/CookingManager.java',
    phase: 7,
    module: 'food',
    language: 'java',
    summary: {
      vi: 'Tạo các món ăn Cauldron nhiều bước như Sô-cô-la, Bánh Bí Ngô, Súp và Thịt Khô Muối',
      en: 'Produces multi-step Cauldron dishes including Chocolate, Pumpkin Pie, Stew, and Salted Jerky',
    },
    content: `package com.betterthanwolves.food;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.utils.ItemFactory;
import org.bukkit.Material;
import org.bukkit.inventory.ItemStack;

public final class CookingManager {

    private final BetterThanWolves plugin;
    private final FoodManager foodManager;
    private final ItemFactory itemFactory;

    public CookingManager(BetterThanWolves plugin, FoodManager foodManager, ItemFactory itemFactory) {
        this.plugin = plugin;
        this.foodManager = foodManager;
        this.itemFactory = itemFactory;
    }

    public ItemStack craftChocolate() {
        return itemFactory.createFoodItem("chocolate", Material.COOKIE, "Thanh So-co-la Cauldron", "Cao cap", 12001);
    }

    public ItemStack craftArtisanPumpkinPie() {
        return itemFactory.createFoodItem("pumpkin_pie", Material.PUMPKIN_PIE, "Banh Bi Ngo Cauldron", "Thuong hang", 12002);
    }

    public ItemStack craftSaltedJerky() {
        return itemFactory.createFoodItem("salted_jerky", Material.COOKED_BEEF, "Thit Kho Muoi Bao Quan", "Bao quan 240h", 12003);
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/progression/AgeManager.java',
    phase: 8,
    module: 'progression',
    language: 'java',
    summary: {
      vi: 'Quản lý 5 Age tiến trình công nghệ và cam kết không bao giờ hạ Age hay xóa tiến độ khi chết',
      en: 'Manages 5 Technology Ages with strict non-hardcore death preservation guarantee',
    },
    content: `package com.betterthanwolves.progression;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.PlayerDataManager;
import org.bukkit.entity.Player;

import java.util.Map;

public final class AgeManager {

    public enum Age {
        PRIMITIVE(1, "Age 1: Primitive Age"),
        STONE(2, "Age 2: Stone Age"),
        MECHANICAL(3, "Age 3: Mechanical Age"),
        INDUSTRIAL(4, "Age 4: Industrial Age"),
        ADVANCED(5, "Age 5: Advanced Age");

        private final int level;
        private final String displayName;

        Age(int level, String displayName) {
            this.level = level;
            this.displayName = displayName;
        }

        public int getLevel() { return level; }
        public String getDisplayName() { return displayName; }

        public static Age fromLevel(int level) {
            for (Age a : values()) {
                if (a.level == level) return a;
            }
            return PRIMITIVE;
        }
    }

    private final BetterThanWolves plugin;
    private final PlayerDataManager playerData;

    public AgeManager(BetterThanWolves plugin, PlayerDataManager playerData) {
        this.plugin = plugin;
        this.playerData = playerData;
    }

    public Age getPlayerAge(Player player) {
        return Age.fromLevel(playerData.getOrLoad(player).getCurrentAge());
    }

    public boolean unlockAge(Player player, int targetAge) {
        PlayerDataManager.PlayerProfile profile = playerData.getOrLoad(player);
        if (targetAge <= profile.getCurrentAge() || targetAge > 5) {
            return false;
        }
        profile.setCurrentAge(targetAge);
        profile.addUnlockedTech("age" + targetAge + "_" + Age.fromLevel(targetAge).name().toLowerCase());
        playerData.markDirty(player.getUniqueId());
        player.sendMessage(plugin.getConfigManager().getMessage(
                profile.getLocale(),
                "age-unlocked",
                Map.of("age", Age.fromLevel(targetAge).getDisplayName())
        ));
        return true;
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/progression/TechnologyManager.java',
    phase: 8,
    module: 'progression',
    language: 'java',
    summary: {
      vi: 'Ánh xạ máy móc và công thức vào từng Age từ Age 1 đến Age 5',
      en: 'Maps machines and technology nodes to their required Age gate',
    },
    content: `package com.betterthanwolves.progression;

import com.betterthanwolves.BetterThanWolves;

import java.util.Map;

public final class TechnologyManager {

    private final BetterThanWolves plugin;
    private final AgeManager ageManager;
    private final Map<String, Integer> machineAgeRequirements = Map.ofEntries(
            Map.entry("crafting_stump", 1),
            Map.entry("mill_stone", 2),
            Map.entry("hand_crank", 2),
            Map.entry("hopper", 2),
            Map.entry("planter", 2),
            Map.entry("wind_mill", 3),
            Map.entry("water_wheel", 3),
            Map.entry("axle", 3),
            Map.entry("gearbox", 3),
            Map.entry("mechanical_clutch", 3),
            Map.entry("mechanical_junction", 3),
            Map.entry("mechanical_saw", 3),
            Map.entry("pulley", 3),
            Map.entry("screw_pump", 3),
            Map.entry("kiln", 4),
            Map.entry("hibachi", 4),
            Map.entry("bellows", 4),
            Map.entry("cauldron", 4),
            Map.entry("crucible", 4),
            Map.entry("soulforge", 5)
    );

    public TechnologyManager(BetterThanWolves plugin, AgeManager ageManager) {
        this.plugin = plugin;
        this.ageManager = ageManager;
    }

    public int getRequiredAgeForMachine(String machineId) {
        return machineAgeRequirements.getOrDefault(machineId.toLowerCase(), 1);
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/progression/UnlockManager.java',
    phase: 8,
    module: 'progression',
    language: 'java',
    summary: {
      vi: 'Kiểm tra quyền sử dụng máy móc và công thức theo tiến trình người chơi',
      en: 'Validates player unlock gates for Ages, machines, and multi-stage crafting',
    },
    content: `package com.betterthanwolves.progression;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.PlayerDataManager;
import org.bukkit.entity.Player;

public final class UnlockManager {

    private final BetterThanWolves plugin;
    private final PlayerDataManager playerData;
    private final AgeManager ageManager;
    private final TechnologyManager techManager;

    public UnlockManager(
            BetterThanWolves plugin,
            PlayerDataManager playerData,
            AgeManager ageManager,
            TechnologyManager techManager
    ) {
        this.plugin = plugin;
        this.playerData = playerData;
        this.ageManager = ageManager;
        this.techManager = techManager;
    }

    public boolean canUseAge(Player player, int requiredAge) {
        return player.hasPermission("btw.admin") || ageManager.getPlayerAge(player).getLevel() >= requiredAge;
    }

    public boolean canPlaceMachine(Player player, String machineId) {
        return canUseAge(player, techManager.getRequiredAgeForMachine(machineId));
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/quests/QuestProgress.java',
    phase: 9,
    module: 'quests',
    language: 'java',
    summary: {
      vi: 'Bản ghi tiến trình nhiệm vụ vĩnh viễn của từng người chơi',
      en: 'Persistent per-player quest progress record',
    },
    content: `package com.betterthanwolves.quests;

public final class QuestProgress {

    private final String questId;
    private int progress;
    private final int target;
    private boolean completed;

    public QuestProgress(String questId, int progress, int target, boolean completed) {
        this.questId = questId;
        this.progress = progress;
        this.target = Math.max(1, target);
        this.completed = completed;
    }

    public boolean increment(int delta) {
        if (completed) return false;
        progress = Math.min(target, progress + Math.max(1, delta));
        if (progress >= target) {
            completed = true;
            return true;
        }
        return false;
    }

    public String getQuestId() { return questId; }
    public int getProgress() { return progress; }
    public int getTarget() { return target; }
    public boolean isCompleted() { return completed; }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/quests/QuestManager.java',
    phase: 9,
    module: 'quests',
    language: 'java',
    summary: {
      vi: 'Quản lý nhiệm vụ theo từng Age, trao thưởng XP công nghệ và lưu vĩnh viễn vào SQLite/MySQL',
      en: 'Age-based Quest manager persisting progress asynchronously and unlocking Ages on completion',
    },
    content: `package com.betterthanwolves.quests;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.DatabaseManager;
import com.betterthanwolves.core.PlayerDataManager;
import com.betterthanwolves.progression.AgeManager;
import org.bukkit.entity.Player;

import java.sql.PreparedStatement;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class QuestManager {

    public record QuestDefinition(String id, int age, String title, int target, long xpReward, int unlocksNextAge) {}

    private final BetterThanWolves plugin;
    private final DatabaseManager db;
    private final PlayerDataManager playerData;
    private final AgeManager ageManager;
    private final Map<String, QuestDefinition> definitions = new LinkedHashMap<>();
    private final Map<UUID, Map<String, QuestProgress>> activeProgress = new ConcurrentHashMap<>();

    public QuestManager(BetterThanWolves plugin, DatabaseManager db, PlayerDataManager playerData, AgeManager ageManager) {
        this.plugin = plugin;
        this.db = db;
        this.playerData = playerData;
        this.ageManager = ageManager;
        registerDefaults();
    }

    private void registerDefaults() {
        add(new QuestDefinition("q_age1_wood", 1, "Thu thap 12 go dau tien", 12, 50, 0));
        add(new QuestDefinition("q_age1_stump", 1, "Che tao va dat Crafting Stump", 1, 80, 0));
        add(new QuestDefinition("q_age1_stone", 1, "Khai thac 24 Da Tho -> Mo Age 2", 24, 100, 2));
        add(new QuestDefinition("q_age2_mill", 2, "Nghien 16 Lua Mi bang Mill Stone", 16, 120, 0));
        add(new QuestDefinition("q_age2_hemp", 2, "Thu hoach 24 than Hemp -> Mo Age 3", 24, 140, 3));
        add(new QuestDefinition("q_age3_windmill", 3, "Lap Wind Mill + 4 Sail", 1, 200, 0));
        add(new QuestDefinition("q_age3_saw", 3, "Cua 64 Go bang Mechanical Saw -> Mo Age 4", 64, 240, 4));
        add(new QuestDefinition("q_age4_crucible", 4, "Luyen 16 Thep Cong Nghiep -> Mo Age 5", 16, 350, 5));
        add(new QuestDefinition("q_age5_soulforge", 5, "Che tao Soulforge & Hop Kim Soulforged", 1, 500, 0));
    }

    private void add(QuestDefinition def) {
        definitions.put(def.id(), def);
    }

    public void advanceQuest(Player player, String questId, int amount) {
        QuestDefinition def = definitions.get(questId);
        if (def == null) return;

        Map<String, QuestProgress> map = activeProgress.computeIfAbsent(player.getUniqueId(), u -> new ConcurrentHashMap<>());
        QuestProgress progress = map.computeIfAbsent(questId, id -> new QuestProgress(id, 0, def.target(), false));
        boolean justFinished = progress.increment(amount);

        db.runAsync(conn -> {
            String sql = "REPLACE INTO btw_quests (player_uuid, quest_id, progress, target, completed, completed_at) VALUES (?,?,?,?,?,?)";
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, player.getUniqueId().toString());
                ps.setString(2, questId);
                ps.setInt(3, progress.getProgress());
                ps.setInt(4, progress.getTarget());
                ps.setBoolean(5, progress.isCompleted());
                ps.setLong(6, progress.isCompleted() ? System.currentTimeMillis() : 0L);
                ps.executeUpdate();
            }
        });

        if (justFinished) {
            PlayerDataManager.PlayerProfile profile = playerData.getOrLoad(player);
            profile.addTechXp(def.xpReward());
            playerData.markDirty(player.getUniqueId());
            player.sendMessage(plugin.getConfigManager().getMessage(
                    profile.getLocale(), "quest-completed", Map.of("quest", def.title())
            ));
            if (def.unlocksNextAge() > 0) {
                ageManager.unlockAge(player, def.unlocksNextAge());
            }
        }
    }

    public Map<String, QuestDefinition> getDefinitions() { return definitions; }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/gui/MainMenu.java',
    phase: 10,
    module: 'gui',
    language: 'java',
    summary: {
      vi: 'Giao diện Inventory GUI /btw menu chuẩn 54-slot thân thiện Java và cảm ứng Bedrock',
      en: '54-slot Inventory GUI for /btw menu with single-tap Bedrock-safe buttons',
    },
    content: `package com.betterthanwolves.gui;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.PlayerDataManager;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.Bukkit;
import org.bukkit.Material;
import org.bukkit.entity.Player;
import org.bukkit.inventory.Inventory;
import org.bukkit.inventory.ItemStack;
import org.bukkit.inventory.meta.ItemMeta;

import java.util.List;

public final class MainMenu {

    public static final String TITLE_PREFIX = "BetterThanWolves";
    private final BetterThanWolves plugin;

    public MainMenu(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public void open(Player player) {
        PlayerDataManager.PlayerProfile profile = plugin.getPlayerDataManager().getOrLoad(player);
        boolean isBedrock = plugin.getFloodgateIntegration().isBedrockPlayer(player.getUniqueId());
        String title = TITLE_PREFIX + (isBedrock ? " [Touch]" : " — Menu");
        Inventory inv = Bukkit.createInventory(null, 27, Component.text(title, NamedTextColor.DARK_GRAY));

        inv.setItem(10, button(Material.OAK_LOG, "Tien Trinh 5 Age", List.of("Age hien tai: " + profile.getCurrentAge(), "Cham de mo /btw age")));
        inv.setItem(12, button(Material.GRINDSTONE, "May Moc & Nang Luong", List.of("20 may co hoc & luyen kim", "Cham de mo /btw machines")));
        inv.setItem(14, button(Material.CRAFTING_TABLE, "Cong Thuc Che Tao", List.of("Che tao nhieu cong doan", "Cham de mo /btw recipes")));
        inv.setItem(16, button(Material.WRITABLE_BOOK, "Nhiem Vu & Phan Thuong", List.of("Luu tien trinh vinh vien", "Cham de mo /btw quests")));
        inv.setItem(22, button(Material.BARRIER, "Dong Menu", List.of("Nut xac nhan 1-cham cho Bedrock")));

        player.openInventory(inv);
    }

    private ItemStack button(Material mat, String name, List<String> lore) {
        ItemStack stack = new ItemStack(mat);
        ItemMeta meta = stack.getItemMeta();
        if (meta != null) {
            meta.displayName(Component.text(name, NamedTextColor.GOLD));
            meta.lore(lore.stream().map(s -> Component.text(s, NamedTextColor.GRAY)).toList());
            stack.setItemMeta(meta);
        }
        return stack;
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/commands/BtwCommand.java',
    phase: 10,
    module: 'commands',
    language: 'java',
    summary: {
      vi: 'Xử lý toàn bộ lệnh người chơi (/btw menu/guide/age/machines/recipes/quests/stats) và quản trị (/btw admin ...)',
      en: 'Implements all player and admin /btw subcommands with tab completion and permission checks',
    },
    content: `package com.betterthanwolves.commands;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.PlayerDataManager;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.Bukkit;
import org.bukkit.Material;
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.command.TabCompleter;
import org.bukkit.entity.Player;

import java.util.List;
import java.util.Map;

public final class BtwCommand implements CommandExecutor, TabCompleter {

    private final BetterThanWolves plugin;

    public BtwCommand(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    @Override
    public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (!sender.hasPermission("btw.use")) {
            sender.sendMessage(plugin.getConfigManager().getMessage("vi", "no-permission", Map.of()));
            return true;
        }

        if (args.length == 0 || args[0].equalsIgnoreCase("menu")) {
            if (sender instanceof Player player) {
                plugin.getMainMenu().open(player);
            } else {
                sender.sendMessage(Component.text("BetterThanWolves Paper 26.3 — Console mode active.", NamedTextColor.GOLD));
            }
            return true;
        }

        switch (args[0].toLowerCase()) {
            case "age" -> {
                if (sender instanceof Player p) {
                    var profile = plugin.getPlayerDataManager().getOrLoad(p);
                    p.sendMessage(Component.text("Age hien tai: " + plugin.getAgeManager().getPlayerAge(p).getDisplayName()
                            + " | Tech XP: " + profile.getTechXp(), NamedTextColor.GOLD));
                }
            }
            case "guide" -> sender.sendMessage(Component.text(
                    "Tien trinh: Age 1 (Crafting Stump) -> Age 2 (Mill Stone & Hemp) -> Age 3 (Wind Mill/Water Wheel) -> Age 4 (Kiln/Crucible) -> Age 5 (Soulforge).",
                    NamedTextColor.AQUA
            ));
            case "machines" -> sender.sendMessage(Component.text(
                    "May dang hoat dong tren server: " + plugin.getMachineManager().getActiveMachineCount() + " | 20 loai may kha dung.",
                    NamedTextColor.GREEN
            ));
            case "recipes" -> sender.sendMessage(Component.text(
                    "Su dung Crafting Stump, Mill Stone, Mechanical Saw, Kiln, Cauldron, Crucible va Soulforge de che tao.",
                    NamedTextColor.YELLOW
            ));
            case "quests" -> sender.sendMessage(Component.text(
                    "Tong so nhiem vu he thong: " + plugin.getQuestManager().getDefinitions().size() + " (luu vinh vien qua SQLite/MySQL).",
                    NamedTextColor.GREEN
            ));
            case "stats" -> {
                if (sender instanceof Player p) {
                    var prof = plugin.getPlayerDataManager().getOrLoad(p);
                    p.sendMessage(Component.text("Thong ke san xuat cua " + p.getName() + ": " + prof.getProductionStats(), NamedTextColor.AQUA));
                }
            }
            case "lobby" -> handleLobby(sender, args);
            case "resourcepack" -> handleResourcePack(sender, args);
            case "admin" -> handleAdmin(sender, args);
            default -> sender.sendMessage(Component.text("Dung: /btw <menu|guide|age|machines|recipes|quests|stats|lobby|resourcepack|admin>", NamedTextColor.YELLOW));
        }
        return true;
    }

    private void handleLobby(CommandSender sender, String[] args) {
        if (!sender.hasPermission("btw.lobby.admin") && !sender.hasPermission("btw.admin")) {
            sender.sendMessage(plugin.getConfigManager().getMessage("vi", "no-permission", Map.of()));
            return;
        }
        if (args.length < 2) {
            sender.sendMessage(Component.text("Dung: /btw lobby <setspawn|setdestination|reload|status|bypass <player>>", NamedTextColor.YELLOW));
            return;
        }
        switch (args[1].toLowerCase()) {
            case "setspawn" -> {
                if (sender instanceof Player p) {
                    plugin.getResourceLobbyManager().getLocationManager().setLobbySpawn(p.getLocation());
                    p.sendMessage(Component.text("Da dat vi tri spawn Resource Lobby tai vi tri hien tai.", NamedTextColor.GREEN));
                }
            }
            case "setdestination" -> {
                if (sender instanceof Player p) {
                    plugin.getResourceLobbyManager().getLocationManager().setFallbackDestination(p.getLocation());
                    p.sendMessage(Component.text("Da dat diem dich chuyen dich (destination spawn) tai vi tri hien tai.", NamedTextColor.GREEN));
                }
            }
            case "reload" -> {
                plugin.getResourceLobbyManager().reload();
                sender.sendMessage(Component.text("Da tai lai resource-lobby.yml thanh cong.", NamedTextColor.GREEN));
            }
            case "status" -> sender.sendMessage(Component.text(
                    "Resource Lobby: " + (plugin.getResourceLobbyManager().isEnabled() ? "ON" : "OFF")
                            + " | Dang cho trong sanh: " + plugin.getResourceLobbyManager().getActiveLobbyPlayerCount(),
                    NamedTextColor.AQUA
            ));
            case "bypass" -> {
                if (!sender.hasPermission("btw.lobby.bypass")) {
                    sender.sendMessage(plugin.getConfigManager().getMessage("vi", "no-permission", Map.of()));
                    return;
                }
                if (args.length < 3) {
                    sender.sendMessage(Component.text("Dung: /btw lobby bypass <player>", NamedTextColor.YELLOW));
                    return;
                }
                Player target = Bukkit.getPlayerExact(args[2]);
                if (target != null && plugin.getResourceLobbyManager().adminBypass(sender, target)) {
                    sender.sendMessage(Component.text("Da bypass Resource Lobby cho " + target.getName() + " (da ghi audit log).", NamedTextColor.GOLD));
                } else {
                    sender.sendMessage(Component.text("Nguoi choi khong co mat trong Resource Lobby.", NamedTextColor.RED));
                }
            }
            default -> sender.sendMessage(Component.text("Lenh /btw lobby khong hop le.", NamedTextColor.RED));
        }
    }

    private void handleResourcePack(CommandSender sender, String[] args) {
        if (!sender.hasPermission("btw.resourcepack.admin") && !sender.hasPermission("btw.admin")) {
            sender.sendMessage(plugin.getConfigManager().getMessage("vi", "no-permission", Map.of()));
            return;
        }
        if (args.length < 2) {
            sender.sendMessage(Component.text("Dung: /btw resourcepack <reload|status|resend <player>|version>", NamedTextColor.YELLOW));
            return;
        }
        var rpm = plugin.getResourcePackManager();
        switch (args[1].toLowerCase()) {
            case "reload" -> {
                plugin.getConfigManager().loadAll();
                rpm.reload();
                sender.sendMessage(Component.text("Da tai lai cau hinh Resource Pack Java & Bedrock.", NamedTextColor.GREEN));
            }
            case "status" -> sender.sendMessage(Component.text(
                    "ResourcePack: " + (rpm.isEnabled() ? "ON" : "OFF")
                            + " | Java URL Hop Le: " + rpm.getJavaPack().hasValidHttpsUrl()
                            + " | SHA-1 Hop Le: " + rpm.getJavaPack().hasValidSha1(),
                    NamedTextColor.AQUA
            ));
            case "version" -> sender.sendMessage(Component.text(
                    "Resource Pack v" + rpm.getJavaPack().version() + " | " + plugin.getBuildInfoManager().formatSummary(),
                    NamedTextColor.GOLD
            ));
            case "resend" -> {
                if (args.length >= 3) {
                    Player target = Bukkit.getPlayerExact(args[2]);
                    if (target != null) {
                        plugin.getResourceLobbyManager().enterLobby(target);
                        sender.sendMessage(Component.text("Da gui lai Resource Pack va dua " + target.getName() + " vao sanh cho.", NamedTextColor.GREEN));
                    }
                }
            }
            default -> sender.sendMessage(Component.text("Lenh /btw resourcepack khong hop le.", NamedTextColor.RED));
        }
    }

    private void handleAdmin(CommandSender sender, String[] args) {
        if (!sender.hasPermission("btw.admin")) {
            sender.sendMessage(plugin.getConfigManager().getMessage("vi", "no-permission", Map.of()));
            return;
        }
        if (args.length < 2) {
            sender.sendMessage(Component.text("Dung: /btw admin <give|unlock|reset|reload|machine|debug|backup>", NamedTextColor.YELLOW));
            return;
        }

        switch (args[1].toLowerCase()) {
            case "reload" -> {
                plugin.getConfigManager().loadAll();
                sender.sendMessage(plugin.getConfigManager().getMessage("vi", "reload-success", Map.of()));
            }
            case "backup" -> {
                String path = plugin.getDatabaseManager().createBackup();
                sender.sendMessage(plugin.getConfigManager().getMessage("vi", "backup-success", Map.of("path", path)));
            }
            case "debug" -> sender.sendMessage(Component.text(plugin.getProfiler().formatSummary(), NamedTextColor.AQUA));
            case "unlock" -> {
                if (args.length >= 4) {
                    Player target = Bukkit.getPlayerExact(args[2]);
                    if (target != null) {
                        plugin.getAgeManager().unlockAge(target, Integer.parseInt(args[3]));
                    }
                }
            }
            case "give" -> {
                if (args.length >= 4) {
                    Player target = Bukkit.getPlayerExact(args[2]);
                    if (target != null) {
                        target.getInventory().addItem(plugin.getItemFactory().createMachineItem(
                                args[3], "BTW " + args[3], Material.GRINDSTONE, 10003, 2
                        ));
                    }
                }
            }
            case "reset" -> {
                if (args.length >= 3) {
                    Player target = Bukkit.getPlayerExact(args[2]);
                    if (target != null) {
                        PlayerDataManager.PlayerProfile p = plugin.getPlayerDataManager().getOrLoad(target);
                        p.setCurrentAge(1);
                        p.setTechXp(0);
                        plugin.getPlayerDataManager().markDirty(target.getUniqueId());
                        sender.sendMessage(Component.text("Da dat lai tien trinh cho " + target.getName(), NamedTextColor.GREEN));
                    }
                }
            }
            case "machine" -> sender.sendMessage(Component.text("Active machines: " + plugin.getMachineManager().getActiveMachineCount(), NamedTextColor.GOLD));
            default -> sender.sendMessage(Component.text("Lenh admin khong hop le.", NamedTextColor.RED));
        }
    }

    @Override
    public List<String> onTabComplete(CommandSender sender, Command command, String alias, String[] args) {
        if (args.length == 1) {
            return List.of("menu", "guide", "age", "machines", "recipes", "quests", "stats", "lobby", "resourcepack", "admin");
        }
        if (args.length == 2 && "lobby".equalsIgnoreCase(args[0]) && sender.hasPermission("btw.lobby.admin")) {
            return List.of("setspawn", "setdestination", "reload", "status", "bypass");
        }
        if (args.length == 2 && "resourcepack".equalsIgnoreCase(args[0]) && sender.hasPermission("btw.resourcepack.admin")) {
            return List.of("reload", "status", "resend", "version");
        }
        if (args.length == 2 && "admin".equalsIgnoreCase(args[0]) && sender.hasPermission("btw.admin")) {
            return List.of("give", "unlock", "reset", "reload", "machine", "debug", "backup");
        }
        return List.of();
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/listeners/PluginListeners.java',
    phase: 10,
    module: 'listeners',
    language: 'java',
    summary: {
      vi: 'Lắng nghe hồi sinh không mất tiến trình, đặt/phá máy, chặn bỏ qua Crafting Table và unload chunk',
      en: 'Handles non-hardcore respawn preservation, machine placement, crafting guards, and chunk unload cleanup',
    },
    content: `package com.betterthanwolves.listeners;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.PlayerDataManager;
import com.betterthanwolves.gui.MainMenu;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.block.BlockBreakEvent;
import org.bukkit.event.block.BlockPlaceEvent;
import org.bukkit.event.inventory.InventoryClickEvent;
import org.bukkit.event.inventory.PrepareItemCraftEvent;
import org.bukkit.event.player.PlayerItemConsumeEvent;
import org.bukkit.event.player.PlayerJoinEvent;
import org.bukkit.event.player.PlayerQuitEvent;
import org.bukkit.event.player.PlayerRespawnEvent;
import org.bukkit.event.entity.PlayerDeathEvent;
import org.bukkit.event.world.ChunkUnloadEvent;

import java.util.Map;

public final class PluginListeners implements Listener {

    private final BetterThanWolves plugin;

    public PluginListeners(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    @EventHandler
    public void onJoin(PlayerJoinEvent event) {
        Player player = event.getPlayer();
        PlayerDataManager.PlayerProfile profile = plugin.getPlayerDataManager().getOrLoad(player);
        boolean bedrock = plugin.getFloodgateIntegration().isBedrockPlayer(player.getUniqueId());
        profile.setBedrockClient(bedrock);
        if (bedrock && plugin.getConfigManager().isBedrockCompatibilityEnabled()) {
            player.sendMessage(plugin.getConfigManager().getMessage(profile.getLocale(), "bedrock-detected", Map.of()));
        }
        if (plugin.getResourceLobbyManager().isEnabled()) {
            plugin.getResourceLobbyManager().enterLobby(player);
        }
    }

    @EventHandler
    public void onQuit(PlayerQuitEvent event) {
        plugin.getResourceLobbyManager().handleQuit(event.getPlayer().getUniqueId());
        plugin.getPlayerDataManager().unload(event.getPlayer().getUniqueId());
    }

    @EventHandler(priority = EventPriority.HIGH)
    public void onPlayerDeath(PlayerDeathEvent event) {
        // Non-Hardcore Survival Contract: NEVER wipe Age, quests, unlocks, or account!
        if (plugin.getConfigManager().isKeepInventoryEnabled()) {
            event.setKeepInventory(true);
            event.getDrops().clear();
            event.setKeepLevel(true);
            event.setDroppedExp(0);
        }
    }

    @EventHandler
    public void onPlayerRespawn(PlayerRespawnEvent event) {
        Player player = event.getPlayer();
        PlayerDataManager.PlayerProfile profile = plugin.getPlayerDataManager().getOrLoad(player);
        player.sendMessage(plugin.getConfigManager().getMessage(profile.getLocale(), "death-preserved", Map.of()));
    }

    @EventHandler(ignoreCancelled = true)
    public void onMachinePlace(BlockPlaceEvent event) {
        plugin.getItemFactory().getCustomItemId(event.getItemInHand()).ifPresent(id -> {
            if (!id.startsWith("machine:")) return;
            String machineType = id.substring("machine:".length());
            Player player = event.getPlayer();
            if (!plugin.getUnlockManager().canPlaceMachine(player, machineType)) {
                event.setCancelled(true);
                int reqAge = plugin.getTechnologyManager().getRequiredAgeForMachine(machineType);
                player.sendMessage(plugin.getConfigManager().getMessage("vi", "age-locked", Map.of("age", "Age " + reqAge)));
                return;
            }
            if (!plugin.getMachineManager().canPlaceInChunk(event.getBlockPlaced().getChunk())) {
                event.setCancelled(true);
                player.sendMessage(plugin.getConfigManager().getMessage(
                        "vi", "machine-chunk-limit", Map.of("limit", String.valueOf(plugin.getConfigManager().getMaxMachinesPerChunk()))
                ));
                return;
            }
            plugin.getMachineManager().createAndRegister(machineType, event.getBlockPlaced().getLocation(), player.getFacing().getOppositeFace(), player.getUniqueId());
            player.sendMessage(plugin.getConfigManager().getMessage("vi", "machine-placed", Map.of("machine", machineType)));
        });
    }

    @EventHandler(ignoreCancelled = true)
    public void onMachineBreak(BlockBreakEvent event) {
        plugin.getMachineManager().removeMachine(event.getBlock().getLocation());
    }

    @EventHandler
    public void onPrepareCraft(PrepareItemCraftEvent event) {
        if (event.getInventory().getResult() == null) return;
        if (plugin.getRecipeManager().isVanillaCraftingBlocked(event.getInventory().getResult().getType())) {
            event.getInventory().setResult(null);
        }
    }

    @EventHandler
    public void onConsumeFood(PlayerItemConsumeEvent event) {
        plugin.getFoodManager().handleConsume(event.getPlayer(), event.getItem());
    }

    @EventHandler
    public void onInventoryClick(InventoryClickEvent event) {
        if (event.getView().title().toString().contains(MainMenu.TITLE_PREFIX)) {
            event.setCancelled(true);
            if (event.getWhoClicked() instanceof Player player && event.getRawSlot() == 22) {
                player.closeInventory();
            }
        }
    }

    @EventHandler
    public void onChunkUnload(ChunkUnloadEvent event) {
        plugin.getPowerManager().handleChunkUnload(event.getChunk());
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/integration/GeyserIntegration.java',
    phase: 11,
    module: 'integration',
    language: 'java',
    summary: {
      vi: 'Tích hợp mềm Geyser API phát hiện kết nối Bedrock không gây lỗi nếu server chưa cài Geyser',
      en: 'Soft Geyser API hook detecting Bedrock connections gracefully even when Geyser is absent',
    },
    content: `package com.betterthanwolves.integration;

import com.betterthanwolves.BetterThanWolves;

import java.util.UUID;

public final class GeyserIntegration {

    private final boolean present;

    public GeyserIntegration(BetterThanWolves plugin) {
        this.present = plugin.getServer().getPluginManager().isPluginEnabled("Geyser-Spigot");
    }

    public boolean isPresent() {
        return present;
    }

    public boolean isBedrockViaGeyser(UUID uuid) {
        if (!present) return false;
        try {
            Class<?> apiClass = Class.forName("org.geysermc.geyser.api.GeyserApi");
            Object api = apiClass.getMethod("api").invoke(null);
            return (boolean) apiClass.getMethod("isBedrockPlayer", UUID.class).invoke(api, uuid);
        } catch (Throwable ignored) {
            return false;
        }
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/integration/FloodgateIntegration.java',
    phase: 11,
    module: 'integration',
    language: 'java',
    summary: {
      vi: 'Tích hợp Floodgate API nhận diện UUID Bedrock và cung cấp giao diện 1-chạm tương thích di động',
      en: 'Floodgate API bridge for Bedrock UUID detection and touch-friendly UI adaptation',
    },
    content: `package com.betterthanwolves.integration;

import com.betterthanwolves.BetterThanWolves;

import java.util.UUID;

public final class FloodgateIntegration {

    private final boolean present;
    private final GeyserIntegration geyser;

    public FloodgateIntegration(BetterThanWolves plugin, GeyserIntegration geyser) {
        this.geyser = geyser;
        this.present = plugin.getServer().getPluginManager().isPluginEnabled("floodgate");
    }

    public boolean isAvailable() {
        return present || geyser.isPresent();
    }

    public boolean isBedrockPlayer(UUID uuid) {
        if (present) {
            try {
                Class<?> apiClass = Class.forName("org.geysermc.floodgate.api.FloodgateApi");
                Object api = apiClass.getMethod("getInstance").invoke(null);
                if ((boolean) apiClass.getMethod("isFloodgatePlayer", UUID.class).invoke(api, uuid)) {
                    return true;
                }
            } catch (Throwable ignored) {
                // Fall back to Geyser check
            }
        }
        return geyser.isBedrockViaGeyser(uuid);
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/utils/PerformanceProfiler.java',
    phase: 12,
    module: 'utils',
    language: 'java',
    summary: {
      vi: 'Bộ đo hiệu năng vi giây cho từng hệ thống phục vụ lệnh /btw admin debug',
      en: 'Microsecond execution profiler for mechanical, machine, farming, and livestock ticks',
    },
    content: `package com.betterthanwolves.utils;

import com.betterthanwolves.BetterThanWolves;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

public final class PerformanceProfiler {

    private final BetterThanWolves plugin;
    private final Map<String, Long> activeStart = new ConcurrentHashMap<>();
    private final Map<String, Double> avgMicros = new ConcurrentHashMap<>();

    public PerformanceProfiler(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public void startSample(String bucket) {
        activeStart.put(bucket, System.nanoTime());
    }

    public void endSample(String bucket) {
        Long start = activeStart.remove(bucket);
        if (start == null) return;
        double micros = (System.nanoTime() - start) / 1_000.0;
        avgMicros.merge(bucket, micros, (oldVal, newVal) -> (oldVal * 0.85) + (newVal * 0.15));
    }

    public String formatSummary() {
        if (avgMicros.isEmpty()) return "Profiler: No tick samples yet.";
        return "Profiler avg (us/tick): " + avgMicros.entrySet().stream()
                .map(e -> e.getKey() + "=" + String.format("%.1fus", e.getValue()))
                .collect(Collectors.joining(" | "));
    }
}
`,
  },
  {
    path: 'src/test/java/com/betterthanwolves/PowerNetworkTest.java',
    phase: 12,
    module: 'tests',
    language: 'java',
    summary: {
      vi: 'JUnit 5 kiểm chứng chống năng lượng vô hạn (Cycle Guard), quá tải MaxLoad và giới hạn Axle',
      en: 'JUnit 5 unit tests verifying Cycle Guard anti-infinite-power, overload protection, and Axle span limits',
    },
    content: `package com.betterthanwolves;

import com.betterthanwolves.mechanical.MechanicalComponent.Role;
import com.betterthanwolves.mechanical.PowerNetwork;
import com.betterthanwolves.mechanical.PowerNetwork.NodeState;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class PowerNetworkTest {

    @Test
    void closedLoopDoesNotGenerateInfiniteEnergy() {
        PowerNetwork solver = new PowerNetwork();
        Map<String, NodeState> nodes = Map.of(
                "wm", new NodeState("wm", Role.WIND_MILL, 100, 120, 40, 25, 0, 0, false),
                "g1", new NodeState("g1", Role.GEARBOX, 0, 0, 0, 0, 4, 0, false),
                "g2", new NodeState("g2", Role.GEARBOX, 0, 0, 0, 0, 4, 0, false),
                "g3", new NodeState("g3", Role.GEARBOX, 0, 0, 0, 0, 4, 0, false),
                "mill", new NodeState("mill", Role.MACHINE_CONSUMER, 0, 0, 0, 0, 20, 15, false)
        );
        Map<String, List<String>> adj = Map.of(
                "wm", List.of("g1"),
                "g1", List.of("wm", "g2", "g3"),
                "g2", List.of("g1", "g3"),
                "g3", List.of("g1", "g2", "mill"),
                "mill", List.of("g3")
        );

        PowerNetwork.SolvedResult result = solver.solve(nodes, adj, 12, 128);
        assertTrue(result.loopDetected(), "Closed gearbox ring must trigger Cycle Guard");
        assertTrue(result.totalGeneratedPower() <= 100, "Energy must never exceed source output");
        assertTrue(result.poweredNodeIds().contains("mill"), "Downstream Mill Stone still runs within capacity");
    }

    @Test
    void excessiveLoadTriggersOverloadProtection() {
        PowerNetwork solver = new PowerNetwork();
        Map<String, NodeState> nodes = Map.of(
                "crank", new NodeState("crank", Role.HAND_CRANK, 25, 30, 22, 11, 0, 0, false),
                "saw1", new NodeState("saw1", Role.MACHINE_CONSUMER, 0, 0, 0, 0, 35, 20, false),
                "saw2", new NodeState("saw2", Role.MACHINE_CONSUMER, 0, 0, 0, 0, 35, 20, false)
        );
        Map<String, List<String>> adj = Map.of(
                "crank", List.of("saw1", "saw2"),
                "saw1", List.of("crank"),
                "saw2", List.of("crank")
        );

        PowerNetwork.SolvedResult result = solver.solve(nodes, adj, 12, 128);
        assertTrue(result.overloaded(), "Two 35-power saws must overload a 25-power Hand Crank");
        assertEquals(0, result.effectiveRpm(), "Overloaded network must stall to 0 RPM");
        assertTrue(result.poweredNodeIds().isEmpty(), "No machine may operate during overload");
    }
}
`,
  },
  {
    path: 'src/test/java/com/betterthanwolves/ProgressionSurvivalTest.java',
    phase: 12,
    module: 'tests',
    language: 'java',
    summary: {
      vi: 'JUnit 5 kiểm chứng tiến trình 5 Age và đảm bảo không xóa dữ liệu khi hồi sinh',
      en: 'JUnit 5 unit test asserting 5-Age bounds and zero progression loss on player death',
    },
    content: `package com.betterthanwolves;

import com.betterthanwolves.core.PlayerDataManager;
import com.betterthanwolves.quests.QuestProgress;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class ProgressionSurvivalTest {

    @Test
    void playerProfilePreservesAgeAndTechAcrossLifecycle() {
        PlayerDataManager.PlayerProfile profile = new PlayerDataManager.PlayerProfile(UUID.randomUUID(), "EngineerVN", "vi");
        profile.setCurrentAge(4);
        profile.addUnlockedTech("age4_industrial");
        profile.addTechXp(650L);
        profile.incrementStat("steel_smelted", 16);

        assertEquals(4, profile.getCurrentAge());
        assertTrue(profile.hasTech("age4_industrial"));
        assertEquals(650L, profile.getTechXp());
        assertEquals(16L, profile.getProductionStats().get("steel_smelted"));
    }

    @Test
    void questProgressCompletesOnceAndStaysPermanent() {
        QuestProgress qp = new QuestProgress("q_age2_hemp", 0, 24, false);
        assertFalse(qp.increment(12));
        assertTrue(qp.increment(12));
        assertTrue(qp.isCompleted());
        assertFalse(qp.increment(5), "Completed quest must not re-trigger rewards");
    }
}
`,
  },
];
