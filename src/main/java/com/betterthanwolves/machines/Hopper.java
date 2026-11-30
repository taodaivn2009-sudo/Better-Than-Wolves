package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import org.bukkit.Location;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.BlockFace;
import org.bukkit.entity.Item;

import java.util.UUID;

public final class Hopper extends AbstractMachine {

    public Hopper(String id, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, "hopper", location, facing, ownerUuid);
    }

    @Override public int getRequiredPower() { return 10; }
    @Override public int getRequiredRpm() { return 10; }
    @Override public int getBaseProcessingTicks() { return 20; }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        if (location.getWorld() == null) return;
        // Pull dropped items above hopper
        if (inputSlot == null) {
            for (Item dropped : location.clone().add(0.5, 1.1, 0.5).getNearbyEntitiesByType(Item.class, 0.8)) {
                inputSlot = dropped.getItemStack().clone();
                dropped.remove();
                dirty = true;
                break;
            }
        }

        // Feed downstream machine beneath hopper
        if (inputSlot != null) {
            Location below = location.clone().add(0, -1, 0);
            plugin.getMachineManager().getMachineAt(below).ifPresent(target -> {
                if (target.getInputSlot() == null) {
                    target.setInputSlot(inputSlot);
                    inputSlot = null;
                    if (powered) {
                        playWorkingEffects(Particle.SMOKE, Sound.BLOCK_WOODEN_TRAPDOOR_OPEN);
                    }
                    dirty = true;
                }
            });
        }
    }
}
