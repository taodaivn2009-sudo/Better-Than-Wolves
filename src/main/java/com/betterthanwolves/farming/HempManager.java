package com.betterthanwolves.farming;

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
