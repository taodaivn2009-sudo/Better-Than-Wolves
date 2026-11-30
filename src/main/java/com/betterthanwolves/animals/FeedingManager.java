package com.betterthanwolves.animals;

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
