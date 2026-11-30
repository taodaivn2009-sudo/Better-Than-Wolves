package com.betterthanwolves.mechanical;

import org.bukkit.Location;
import org.bukkit.block.BlockFace;

public final class MechanicalComponent {

    public enum Role {
        WIND_MILL,
        WATER_WHEEL,
        HAND_CRANK,
        AXLE,
        GEARBOX,
        CLUTCH,
        JUNCTION,
        DISTRIBUTOR,
        CONTROLLER,
        MACHINE_CONSUMER
    }

    private final Location location;
    private final Role role;
    private BlockFace facing;
    private int rpm;
    private int torque;
    private int generatedPower;
    private int maxLoad;
    private double efficiency;
    private int requiredPower;
    private int requiredRpm;
    private boolean redstoneHalted;
    private boolean overloaded;
    private boolean loopDetected;
    private long handCrankExpiresAt;

    public MechanicalComponent(Location location, Role role, BlockFace facing) {
        this.location = location;
        this.role = role;
        this.facing = facing;
    }

    public boolean isGenerator() {
        return role == Role.WIND_MILL || role == Role.WATER_WHEEL || role == Role.HAND_CRANK;
    }

    public boolean isTransmission() {
        return role == Role.AXLE || role == Role.GEARBOX || role == Role.CLUTCH
                || role == Role.JUNCTION || role == Role.DISTRIBUTOR || role == Role.CONTROLLER;
    }

    public boolean resetsAxleSpan() {
        return role == Role.GEARBOX || role == Role.JUNCTION || role == Role.DISTRIBUTOR;
    }

    public Location getLocation() { return location; }
    public Role getRole() { return role; }
    public BlockFace getFacing() { return facing; }
    public void setFacing(BlockFace facing) { this.facing = facing; }
    public int getRpm() { return rpm; }
    public void setRpm(int rpm) { this.rpm = Math.max(0, rpm); }
    public int getTorque() { return torque; }
    public void setTorque(int torque) { this.torque = Math.max(0, torque); }
    public int getGeneratedPower() { return generatedPower; }
    public void setGeneratedPower(int generatedPower) { this.generatedPower = Math.max(0, generatedPower); }
    public int getMaxLoad() { return maxLoad; }
    public void setMaxLoad(int maxLoad) { this.maxLoad = Math.max(0, maxLoad); }
    public double getEfficiency() { return efficiency; }
    public void setEfficiency(double efficiency) { this.efficiency = Math.max(0.0, Math.min(1.0, efficiency)); }
    public int getRequiredPower() { return requiredPower; }
    public void setRequiredPower(int requiredPower) { this.requiredPower = Math.max(0, requiredPower); }
    public int getRequiredRpm() { return requiredRpm; }
    public void setRequiredRpm(int requiredRpm) { this.requiredRpm = Math.max(0, requiredRpm); }
    public boolean isRedstoneHalted() { return redstoneHalted; }
    public void setRedstoneHalted(boolean redstoneHalted) { this.redstoneHalted = redstoneHalted; }
    public boolean isOverloaded() { return overloaded; }
    public void setOverloaded(boolean overloaded) { this.overloaded = overloaded; }
    public boolean isLoopDetected() { return loopDetected; }
    public void setLoopDetected(boolean loopDetected) { this.loopDetected = loopDetected; }
    public long getHandCrankExpiresAt() { return handCrankExpiresAt; }
    public void setHandCrankExpiresAt(long handCrankExpiresAt) { this.handCrankExpiresAt = handCrankExpiresAt; }
}
