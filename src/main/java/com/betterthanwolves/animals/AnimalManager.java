package com.betterthanwolves.animals;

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
