package com.betterthanwolves.food;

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
