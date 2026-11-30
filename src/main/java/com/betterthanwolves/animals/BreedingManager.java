package com.betterthanwolves.animals;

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
