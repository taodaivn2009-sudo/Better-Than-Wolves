package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.RecipeManager;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.BlockFace;

import java.util.UUID;

public final class Crucible extends AbstractMachine {

    public Crucible(String id, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, "crucible", location, facing, ownerUuid);
    }

    @Override public int getRequiredPower() { return 0; }
    @Override public int getRequiredRpm() { return 0; }
    @Override public int getBaseProcessingTicks() { return 180; }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        if (inputSlot == null) return;
        Material beneath = location.getBlock().getRelative(BlockFace.DOWN).getType();
        if (beneath != Material.SOUL_FIRE && beneath != Material.MAGMA_BLOCK) return;

        plugin.getRecipeManager().matchRecipe(RecipeManager.Station.CRUCIBLE, inputSlot, null).ifPresent(recipe -> {
            progressTicks += 10;
            playWorkingEffects(Particle.LAVA, Sound.BLOCK_BLASTFURNACE_FIRE_CRACKLE);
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
