package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.Block;
import org.bukkit.block.BlockFace;

import java.util.UUID;

public final class AuxiliaryMachines extends AbstractMachine {

    public AuxiliaryMachines(String id, String type, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, type, location, facing, ownerUuid);
    }

    @Override
    public int getRequiredPower() {
        return switch (type) {
            case "bellows" -> 20;
            case "screw_pump" -> 25;
            case "pulley" -> 30;
            default -> 0;
        };
    }

    @Override
    public int getRequiredRpm() {
        return switch (type) {
            case "bellows" -> 15;
            case "screw_pump", "pulley" -> 20;
            default -> 0;
        };
    }

    @Override
    public int getBaseProcessingTicks() { return 40; }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        switch (type) {
            case "bellows" -> {
                if (!powered || rpm < getRequiredRpm()) return;
                Block target = location.getBlock().getRelative(facing);
                if (target.getType() == Material.MAGMA_BLOCK) {
                    Block above = target.getRelative(BlockFace.UP);
                    if (above.getType().isAir() || above.getType() == Material.FIRE) {
                        above.setType(Material.SOUL_FIRE); // Stoked flame!
                    }
                    playWorkingEffects(Particle.CLOUD, Sound.ENTITY_ENDER_DRAGON_FLAP);
                }
            }
            case "screw_pump" -> {
                if (!powered || rpm < getRequiredRpm()) return;
                Block intake = location.getBlock().getRelative(BlockFace.DOWN);
                Block outlet = location.getBlock().getRelative(BlockFace.UP);
                if (intake.getType() == Material.WATER && outlet.getType().isAir()) {
                    outlet.setType(Material.WATER);
                    playWorkingEffects(Particle.SPLASH, Sound.BLOCK_WATER_AMBIENT);
                }
            }
            case "pulley" -> {
                if (location.getBlock().isBlockIndirectlyPowered()) return; // Brake engaged
                Block below = location.getBlock().getRelative(BlockFace.DOWN);
                if (powered && below.getType() == Material.CHAIN) {
                    below.setType(Material.AIR);
                    playWorkingEffects(Particle.CRIT, Sound.BLOCK_CHAIN_BREAK);
                } else if (!powered && below.getType().isAir()) {
                    below.setType(Material.CHAIN);
                    playWorkingEffects(Particle.CRIT, Sound.BLOCK_CHAIN_PLACE);
                }
            }
            case "hibachi" -> {
                Block block = location.getBlock();
                Block above = block.getRelative(BlockFace.UP);
                if (block.isBlockIndirectlyPowered() && above.getType().isAir()) {
                    above.setType(Material.FIRE);
                } else if (!block.isBlockIndirectlyPowered() && (above.getType() == Material.FIRE || above.getType() == Material.SOUL_FIRE)) {
                    above.setType(Material.AIR);
                }
            }
            default -> {
                // Wind Mill, Water Wheel, Axle, Gearbox, Clutch, Junction, Hand Crank, Crafting Stump
                if (powered && (type.equals("wind_mill") || type.equals("water_wheel"))) {
                    playWorkingEffects(Particle.WHITE_ASH, Sound.BLOCK_WOODEN_BUTTON_CLICK_ON);
                }
            }
        }
    }
}
