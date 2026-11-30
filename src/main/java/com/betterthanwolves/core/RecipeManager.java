package com.betterthanwolves.core;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.progression.UnlockManager;
import com.betterthanwolves.utils.ItemFactory;
import org.bukkit.Material;
import org.bukkit.entity.Player;
import org.bukkit.inventory.ItemStack;

import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

public final class RecipeManager {

    public enum Station {
        PRIMITIVE,
        CRAFTING_STUMP,
        MILL_STONE,
        MECHANICAL_SAW,
        KILN,
        CAULDRON,
        CRUCIBLE,
        SOULFORGE
    }

    public record BtwRecipe(
            String id,
            Station station,
            int requiredAge,
            String inputKey,
            int inputAmount,
            ItemStack output,
            ItemStack byproduct,
            int durationTicks,
            int requiredPower,
            double successRate
    ) {}

    private final BetterThanWolves plugin;
    private final ItemFactory itemFactory;
    private final UnlockManager unlockManager;
    private final Map<Station, List<BtwRecipe>> recipesByStation = new EnumMap<>(Station.class);
    private final Set<Material> blockedVanillaBypass = Set.of(
            Material.BREAD,
            Material.PUMPKIN_PIE,
            Material.ANVIL,
            Material.CAULDRON,
            Material.HOPPER
    );

    public RecipeManager(BetterThanWolves plugin, ItemFactory itemFactory, UnlockManager unlockManager) {
        this.plugin = plugin;
        this.itemFactory = itemFactory;
        this.unlockManager = unlockManager;
        for (Station s : Station.values()) {
            recipesByStation.put(s, new ArrayList<>());
        }
    }

    public void registerAllRecipes() {
        register(new BtwRecipe(
                "mill_wheat_flour", Station.MILL_STONE, 2,
                Material.WHEAT.name(), 2,
                itemFactory.createCustomItem("wheat_flour", Material.SUGAR, "Bot Mi Min (Wheat Flour)", 11001, List.of("Nguyen lieu lam banh & Cauldron")),
                itemFactory.createCustomItem("chaff", Material.WHEAT_SEEDS, "Cam Gia Suc (Chaff)", 11002, List.of("Thuc an cho Bo & Cuu")),
                100, 20, 1.0
        ));

        register(new BtwRecipe(
                "mill_hemp_fiber", Station.MILL_STONE, 2,
                "hemp_stalk", 2,
                itemFactory.createCustomItem("hemp_fiber", Material.STRING, "Soi Gai Dau (Hemp Fiber)", 11003, List.of("Che tao Hemp Rope va Sail")),
                itemFactory.createCustomItem("hemp_seeds", Material.MELON_SEEDS, "Hat Gai Dau (Hemp Seeds)", 11004, List.of("Gieo trong trong Planter")),
                100, 20, 1.0
        ));

        register(new BtwRecipe(
                "stump_hemp_rope", Station.CRAFTING_STUMP, 2,
                "hemp_fiber", 6,
                itemFactory.createCustomItem("hemp_rope", Material.LEAD, "Day Thung Hemp (Hemp Rope)", 11005, List.of("Dung cho Pulley, Axle va Sail")),
                null, 80, 0, 1.0
        ));

        register(new BtwRecipe(
                "stump_windmill_sail", Station.CRAFTING_STUMP, 3,
                "hemp_rope", 4,
                itemFactory.createCustomItem("windmill_sail", Material.WHITE_BANNER, "Canh Buom (Windmill Sail)", 11006, List.of("Lap vao Wind Mill de tang cong suat")),
                null, 120, 0, 1.0
        ));

        register(new BtwRecipe(
                "saw_wood_gear", Station.MECHANICAL_SAW, 3,
                Material.OAK_LOG.name(), 1,
                itemFactory.createCustomItem("wood_gear", Material.CLOCK, "Banh Rang Go (Wooden Gear)", 11007, List.of("Linh kien Gearbox & Mechanical Saw")),
                itemFactory.createCustomItem("sawdust", Material.GLOWSTONE_DUST, "Mun Cua (Sawdust)", 11008, List.of("Nhien lieu phu")),
                60, 35, 1.0
        ));

        register(new BtwRecipe(
                "kiln_firebrick", Station.KILN, 4,
                Material.CLAY_BALL.name(), 4,
                itemFactory.createCustomItem("firebrick", Material.BRICK, "Gach Chiu Nhiet (Firebrick)", 11009, List.of("Xay dung Kiln & Crucible")),
                null, 160, 20, 0.96
        ));

        register(new BtwRecipe(
                "cauldron_chocolate", Station.CAULDRON, 4,
                Material.COCOA_BEANS.name(), 2,
                itemFactory.createFoodItem("chocolate", Material.COOKIE, "Thanh So-co-la Cauldron", "Cao cap", 12001),
                null, 120, 0, 1.0
        ));

        register(new BtwRecipe(
                "crucible_industrial_steel", Station.CRUCIBLE, 4,
                Material.IRON_INGOT.name(), 2,
                itemFactory.createCustomItem("industrial_steel", Material.NETHERITE_SCRAP, "Thoi Thep Cong Nghiep", 11010, List.of("Luyen trong Crucible voi lua Stoked")),
                null, 180, 20, 0.95
        ));

        register(new BtwRecipe(
                "soulforge_soul_steel", Station.SOULFORGE, 5,
                "industrial_steel", 4,
                itemFactory.createCustomItem("soulforged_steel", Material.NETHERITE_INGOT, "Hop Kim Soulforged Steel", 11011, List.of("Vat lieu cao cap nhat Age 5")),
                null, 200, 40, 0.98
        ));
    }

    public void register(BtwRecipe recipe) {
        recipesByStation.get(recipe.station()).add(recipe);
    }

    public boolean isVanillaCraftingBlocked(Material result) {
        return blockedVanillaBypass.contains(result);
    }

    public Optional<BtwRecipe> matchRecipe(Station station, ItemStack input, Player player) {
        if (input == null || input.getType().isAir()) return Optional.empty();
        String key = itemFactory.getCustomItemId(input).orElse(input.getType().name());
        for (BtwRecipe recipe : recipesByStation.getOrDefault(station, List.of())) {
            if (recipe.inputKey().equalsIgnoreCase(key) && input.getAmount() >= recipe.inputAmount()) {
                if (player == null || unlockManager.canUseAge(player, recipe.requiredAge())) {
                    return Optional.of(recipe);
                }
            }
        }
        return Optional.empty();
    }

    public List<BtwRecipe> getRecipes(Station station) {
        return Collections.unmodifiableList(recipesByStation.getOrDefault(station, List.of()));
    }
}
