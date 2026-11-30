package com.betterthanwolves.utils;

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
