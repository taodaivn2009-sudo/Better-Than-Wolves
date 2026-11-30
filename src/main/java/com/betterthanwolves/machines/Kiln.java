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

public final class Kiln extends AbstractMachine {

    public Kiln(String id, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, "kiln", location, facing, ownerUuid);
    }

    @Override public int getRequiredPower() { return 0; }
    @Override public int getRequiredRpm() { return 0; }
    @Override public int getBaseProcessingTicks() { return 160; }

    public boolean isValidKilnStructure() {
        Block center = location.getBlock();
        int brickWalls = 0;
        for (BlockFace face : new BlockFace[]{BlockFace.NORTH, BlockFace.SOUTH, BlockFace.EAST, BlockFace.WEST, BlockFace.UP}) {
            if (center.getRelative(face).getType() == Material.BRICKS) {
                brickWalls++;
            }
        }
        Block below = center.getRelative(BlockFace.DOWN);
        return brickWalls >= 3 && (below.getType() == Material.MAGMA_BLOCK || below.getType() == Material.SOUL_FIRE);
    }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        if (!isValidKilnStructure() || inputSlot == null) return;

        plugin.getRecipeManager().matchRecipe(RecipeManager.Station.KILN, inputSlot, null).ifPresent(recipe -> {
            progressTicks += 10;
            playWorkingEffects(Particle.FLAME, Sound.BLOCK_FURNACE_FIRE_CRACKLE);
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
