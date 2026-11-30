package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.RecipeManager;
import org.bukkit.Location;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.BlockFace;

import java.util.UUID;

public final class Soulforge extends AbstractMachine {

    public Soulforge(String id, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, "soulforge", location, facing, ownerUuid);
    }

    @Override public int getRequiredPower() { return 40; }
    @Override public int getRequiredRpm() { return 30; }
    @Override public int getBaseProcessingTicks() { return 200; }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        if (!powered || rpm < getRequiredRpm() || inputSlot == null) return;

        plugin.getRecipeManager().matchRecipe(RecipeManager.Station.SOULFORGE, inputSlot, null).ifPresent(recipe -> {
            progressTicks += 10;
            playWorkingEffects(Particle.SOUL_FIRE_FLAME, Sound.BLOCK_ANVIL_USE);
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
