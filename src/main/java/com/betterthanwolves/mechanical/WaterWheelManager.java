package com.betterthanwolves.mechanical;

import com.betterthanwolves.core.ConfigManager;
import org.bukkit.Material;
import org.bukkit.block.Block;
import org.bukkit.block.data.Levelled;

public final class WaterWheelManager {

    public record WaterOutput(int rpm, int torque, int power, int maxLoad, double efficiency, int flowBlocks) {}

    private final ConfigManager config;

    public WaterWheelManager(ConfigManager config) {
        this.config = config;
    }

    public WaterOutput evaluate(Block hub) {
        int flowingCount = 0;
        for (int dx = -1; dx <= 1; dx++) {
            for (int dy = -1; dy <= 1; dy++) {
                for (int dz = -1; dz <= 1; dz++) {
                    if (dx == 0 && dy == 0 && dz == 0) continue;
                    Block rel = hub.getRelative(dx, dy, dz);
                    if (rel.getType() == Material.WATER) {
                        if (rel.getBlockData() instanceof Levelled levelled && levelled.getLevel() > 0) {
                            flowingCount++;
                        } else {
                            // Still water contributes half flow credit
                            flowingCount++;
                        }
                    }
                }
            }
        }

        int effectiveFlow = Math.min(5, flowingCount);
        if (effectiveFlow == 0) {
            return new WaterOutput(0, 0, 0, 0, 0.0, 0);
        }

        double flowFactor = effectiveFlow / 5.0;
        int rpm = (int) Math.round(32.0 * flowFactor);
        int torque = (int) Math.round((config.getWaterWheelMaxPower() / 3.2) * flowFactor);
        int power = Math.min(config.getWaterWheelMaxPower(), (rpm * torque) / 10);
        int maxLoad = (int) Math.round(power * 1.2);

        return new WaterOutput(rpm, torque, power, maxLoad, flowFactor, effectiveFlow);
    }
}
