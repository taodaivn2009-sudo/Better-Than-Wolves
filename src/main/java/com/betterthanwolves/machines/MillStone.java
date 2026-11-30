package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.RecipeManager;
import org.bukkit.Location;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.BlockFace;

import java.util.Optional;
import java.util.UUID;

public final class MillStone extends AbstractMachine {

    public MillStone(String id, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, "mill_stone", location, facing, ownerUuid);
    }

    @Override public int getRequiredPower() { return 20; }
    @Override public int getRequiredRpm() { return 15; }
    @Override public int getBaseProcessingTicks() { return 100; }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        if (!powered || rpm < getRequiredRpm() || inputSlot == null) {
            return;
        }
        Optional<RecipeManager.BtwRecipe> match = plugin.getRecipeManager()
                .matchRecipe(RecipeManager.Station.MILL_STONE, inputSlot, null);
        if (match.isEmpty()) return;

        RecipeManager.BtwRecipe recipe = match.get();
        int step = Math.max(10, (int) Math.round(10.0 * (rpm / 20.0) * plugin.getConfigManager().getCraftingSpeedMultiplier()));
        progressTicks += step;
        playWorkingEffects(Particle.CRIT, Sound.BLOCK_GRINDSTONE_USE);

        if (progressTicks >= recipe.durationTicks()) {
            progressTicks = 0;
            int remaining = inputSlot.getAmount() - recipe.inputAmount();
            inputSlot = remaining > 0 ? inputSlot.asQuantity(remaining) : null;
            outputSlot = recipe.output().clone();
            if (recipe.byproduct() != null && location.getWorld() != null) {
                location.getWorld().dropItemNaturally(location.clone().add(0.5, 0.7, 0.5), recipe.byproduct().clone());
            }
            dirty = true;
        }
    }
}
