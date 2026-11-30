package com.betterthanwolves.mechanical;

import org.bukkit.block.Block;

public final class GearboxManager {

    public boolean isHaltedByRedstone(MechanicalComponent component, Block block) {
        if (component.getRole() == MechanicalComponent.Role.GEARBOX
                || component.getRole() == MechanicalComponent.Role.CLUTCH
                || component.getRole() == MechanicalComponent.Role.CONTROLLER) {
            return block.isBlockIndirectlyPowered() || block.isBlockPowered();
        }
        return false;
    }
}
