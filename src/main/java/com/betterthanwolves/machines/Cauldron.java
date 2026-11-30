package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.RecipeManager;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.Block;
import org.bukkit.block.BlockFace;

import java.util.UUID;

public final class Cauldron extends AbstractMachine {

    public Cauldron(String id, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, "cauldron", location, facing, ownerUuid);
    }

    @Override public int getRequiredPower() { return 0; }
    @Override public int getRequiredRpm() { return 0; }
    @Override public int getBaseProcessingTicks() { return 120; }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        if (inputSlot == null) return;
        Block heatSource = location.getBlock().getRelative(BlockFace.DOWN);
        boolean stoked = heatSource.getType() == Material.SOUL_FIRE;
        boolean heated = stoked || heatSource.getType() == Material.MAGMA_BLOCK || heatSource.getType() == Material.CAMPFIRE;
        if (!heated) return;

        plugin.getRecipeManager().matchRecipe(RecipeManager.Station.CAULDRON, inputSlot, null).ifPresent(recipe -> {
            progressTicks += stoked ? 20 : 10;
            playWorkingEffects(Particle.BUBBLE_POP, Sound.BLOCK_BUBBLE_COLUMN_UPWARDS_AMBIENT);
            if (progressTicks >= recipe.durationTicks()) {
                progressTicks = 0;
                int rem = inputSlot.getAmount() - recipe.inputAmount();
                inputSlot = rem > 0 ? inputSlot.asQuantity(rem) : null;
                outputSlot = recipe.output().clone();
                dirty = true;
            }
        });
    }
}
