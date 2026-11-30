package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import org.bukkit.Location;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.BlockFace;

import java.util.UUID;

public final class Planter extends AbstractMachine {

    private int moistureLevel = 100;

    public Planter(String id, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, "planter", location, facing, ownerUuid);
    }

    @Override public int getRequiredPower() { return 0; }
    @Override public int getRequiredRpm() { return 0; }
    @Override public int getBaseProcessingTicks() { return 200; }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        progressTicks += 10;
        if (progressTicks >= getBaseProcessingTicks()) {
            progressTicks = 0;
            moistureLevel = Math.min(100, moistureLevel + 10);
            plugin.getCropManager().boostPlanterCrop(location.clone().add(0, 1, 0), moistureLevel);
            playWorkingEffects(Particle.HAPPY_VILLAGER, Sound.ITEM_BONE_MEAL_USE);
        }
    }
}
