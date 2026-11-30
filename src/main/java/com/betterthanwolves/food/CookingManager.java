package com.betterthanwolves.food;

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
