package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.RecipeManager;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.Block;
import org.bukkit.block.BlockFace;
import org.bukkit.inventory.ItemStack;

import java.util.UUID;

public final class MechanicalSaw extends AbstractMachine {

    public MechanicalSaw(String id, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, "mechanical_saw", location, facing, ownerUuid);
    }

    @Override public int getRequiredPower() { return 35; }
    @Override public int getRequiredRpm() { return 25; }
    @Override public int getBaseProcessingTicks() { return 60; }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        if (!powered || rpm < getRequiredRpm()) return;

        Block front = location.getBlock().getRelative(facing);
        if (!front.getType().name().endsWith("_LOG")) {
            progressTicks = 0;
            return;
        }

        progressTicks += 15;
        playWorkingEffects(Particle.WAX_OFF, Sound.UI_STONECUTTER_TAKE_RESULT);

        if (progressTicks >= getBaseProcessingTicks()) {
            progressTicks = 0;
            ItemStack logStack = new ItemStack(front.getType(), 1);
            front.setType(Material.AIR);
            plugin.getRecipeManager().matchRecipe(RecipeManager.Station.MECHANICAL_SAW, logStack, null)
                    .ifPresent(recipe -> {
                        front.getWorld().dropItemNaturally(front.getLocation().add(0.5, 0.5, 0.5), recipe.output().clone());
                        if (recipe.byproduct() != null) {
                            front.getWorld().dropItemNaturally(front.getLocation().add(0.5, 0.5, 0.5), recipe.byproduct().clone());
                        }
                    });
            dirty = true;
        }
    }
}
