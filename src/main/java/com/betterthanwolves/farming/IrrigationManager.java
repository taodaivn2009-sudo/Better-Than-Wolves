package com.betterthanwolves.farming;

import org.bukkit.Material;
import org.bukkit.block.Block;

public final class IrrigationManager {

    public int measureMoisture(Block cropBlock) {
        Block soil = cropBlock.getRelative(0, -1, 0);
        if (soil.getType() == Material.COMPOSTER) return 100;
        for (int dx = -4; dx <= 4; dx++) {
            for (int dz = -4; dz <= 4; dz++) {
                if (soil.getRelative(dx, 0, dz).getType() == Material.WATER) {
                    int dist = Math.max(Math.abs(dx), Math.abs(dz));
                    return Math.max(40, 100 - (dist * 12));
                }
            }
        }
        return cropBlock.getWorld().hasStorm() ? 75 : 20;
    }
}
