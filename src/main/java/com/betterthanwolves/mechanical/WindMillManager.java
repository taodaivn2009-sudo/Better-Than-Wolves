package com.betterthanwolves.mechanical;

import com.betterthanwolves.core.ConfigManager;
import org.bukkit.World;
import org.bukkit.block.Block;

public final class WindMillManager {

    public record WindOutput(int rpm, int torque, int power, int maxLoad, double efficiency, boolean obstructed) {}

    private final ConfigManager config;

    public WindMillManager(ConfigManager config) {
        this.config = config;
    }

    public WindOutput evaluate(Block hub, int attachedSails) {
        int maxSails = Math.max(1, config.getWindMillSailsMax());
        int clampedSails = Math.max(0, Math.min(attachedSails, maxSails));
        if (clampedSails == 0) {
            return new WindOutput(0, 0, 0, 0, 0.0, false);
        }

        boolean obstructed = checkObstruction(hub);
        World world = hub.getWorld();
        double weatherMult = world.isThundering() ? 1.35 : (world.hasStorm() ? 1.10 : 1.0);
        double altitudeBonus = hub.getY() >= 85 ? 1.08 : 1.0;
        double obstructionMult = obstructed ? 0.35 : 1.0;

        double sailFactor = (double) clampedSails / maxSails;
        double efficiency = Math.min(1.0, sailFactor * obstructionMult);
        int rpm = (int) Math.round(48.0 * sailFactor * weatherMult * obstructionMult);
        int torque = (int) Math.round((config.getWindMillMaxPower() / 4.8) * sailFactor * obstructionMult * altitudeBonus);
        int cap = (int) Math.round(config.getWindMillMaxPower() * weatherMult);
        int power = Math.min(cap, (rpm * torque) / 10);
        int maxLoad = (int) Math.round(power * 1.15);

        return new WindOutput(rpm, torque, power, maxLoad, efficiency, obstructed);
    }

    private boolean checkObstruction(Block hub) {
        int solidBlocks = 0;
        for (int dx = -2; dx <= 2; dx++) {
            for (int dy = -2; dy <= 2; dy++) {
                if (dx == 0 && dy == 0) continue;
                Block candidate = hub.getRelative(dx, dy, 0);
                if (!candidate.getType().isAir()) {
                    solidBlocks++;
                    if (solidBlocks >= 4) return true;
                }
            }
        }
        return false;
    }
}
