package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import org.bukkit.Location;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.BlockFace;
import org.bukkit.inventory.ItemStack;

import java.util.UUID;

public abstract class AbstractMachine {

    protected final String id;
    protected final String type;
    protected final Location location;
    protected final BlockFace facing;
    protected final UUID ownerUuid;
    protected int progressTicks;
    protected ItemStack inputSlot;
    protected ItemStack outputSlot;
    protected boolean dirty;

    protected AbstractMachine(String id, String type, Location location, BlockFace facing, UUID ownerUuid) {
        this.id = id;
        this.type = type;
        this.location = location;
        this.facing = facing;
        this.ownerUuid = ownerUuid;
    }

    public abstract int getRequiredPower();
    public abstract int getRequiredRpm();
    public abstract int getBaseProcessingTicks();
    public abstract void tick(BetterThanWolves plugin, boolean powered, int rpm);

    protected void playWorkingEffects(Particle particle, Sound sound) {
        if (location.getWorld() == null) return;
        location.getWorld().spawnParticle(particle, location.clone().add(0.5, 1.05, 0.5), 4, 0.2, 0.1, 0.2, 0.01);
        if (progressTicks % 40 == 0) {
            location.getWorld().playSound(location, sound, 0.35f, 1.0f);
        }
    }

    public String serializeStateJson() {
        return "{\"progress\":" + progressTicks
                + ",\"input\":\"" + (inputSlot != null ? inputSlot.getType().name() : "NONE") + "\""
                + ",\"output\":\"" + (outputSlot != null ? outputSlot.getType().name() : "NONE") + "\"}";
    }

    public String getId() { return id; }
    public String getType() { return type; }
    public Location getLocation() { return location; }
    public BlockFace getFacing() { return facing; }
    public UUID getOwnerUuid() { return ownerUuid; }
    public int getProgressTicks() { return progressTicks; }
    public ItemStack getInputSlot() { return inputSlot; }
    public void setInputSlot(ItemStack inputSlot) { this.inputSlot = inputSlot; this.dirty = true; }
    public ItemStack getOutputSlot() { return outputSlot; }
    public void setOutputSlot(ItemStack outputSlot) { this.outputSlot = outputSlot; this.dirty = true; }
    public boolean isDirty() { return dirty; }
    public void clearDirty() { this.dirty = false; }
}
