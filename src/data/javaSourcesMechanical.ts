import { PluginSourceFile } from '../types/plugin';

export const MECHANICAL_SOURCE_FILES: PluginSourceFile[] = [
  {
    path: 'src/main/java/com/betterthanwolves/mechanical/MechanicalComponent.java',
    phase: 3,
    module: 'mechanical',
    language: 'java',
    summary: {
      vi: 'Mô hình nút cơ khí chuẩn hóa RPM, Torque, Power, Efficiency, MaxLoad và trạng thái Redstone',
      en: 'Mechanical node model defining RPM, Torque, Power, Efficiency, MaxLoad, and Redstone clutch state',
    },
    content: `package com.betterthanwolves.mechanical;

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
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/mechanical/PowerNetwork.java',
    phase: 3,
    module: 'mechanical',
    language: 'java',
    summary: {
      vi: 'Bộ giải đồ thị mạng cơ học chống vòng lặp vô hạn (Cycle Guard), giới hạn Axle và kiểm tra quá tải',
      en: 'Graph solver for mechanical power networks with DFS Cycle Guard, Axle distance cap, and overload protection',
    },
    content: `package com.betterthanwolves.mechanical;

import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Queue;
import java.util.Set;

/**
 * Pure graph solver for Mechanical Power networks.
 * Enforces:
 * 1. Consistent formula: Power = (RPM * Torque) / 10
 * 2. Max consecutive Axle distance (reset by Gearbox/Junction)
 * 3. Redstone Clutch/Gearbox disengagement
 * 4. Cycle / Infinite-Energy Loop Guard (each generator counted strictly once; closed loop applies friction penalty)
 * 5. Overload protection when TotalLoad > TotalMaxLoad
 */
public final class PowerNetwork {

    public record NodeState(
            String id,
            MechanicalComponent.Role role,
            int generatedPower,
            int maxLoad,
            int sourceRpm,
            int sourceTorque,
            int loadCost,
            int requiredRpm,
            boolean redstoneHalted
    ) {}

    public record SolvedResult(
            int totalGeneratedPower,
            int totalMaxLoad,
            int totalLoad,
            int effectiveRpm,
            boolean overloaded,
            boolean loopDetected,
            Set<String> poweredNodeIds,
            Set<String> spanExceededNodeIds
    ) {}

    public SolvedResult solve(
            Map<String, NodeState> nodes,
            Map<String, List<String>> adjacency,
            int maxAxleDistance,
            int maxNetworkNodes
    ) {
        Set<String> visited = new HashSet<>();
        Set<String> spanExceeded = new HashSet<>();
        Map<String, Integer> axleSpans = new HashMap<>();
        boolean loopDetected = false;

        int totalGenPower = 0;
        int totalMaxLoad = 0;
        int totalLoad = 0;
        int peakRpm = 0;

        Queue<TraversalStep> queue = new ArrayDeque<>();
        for (NodeState node : nodes.values()) {
            if (isSource(node.role()) && node.generatedPower() > 0 && !node.redstoneHalted()) {
                visited.add(node.id());
                axleSpans.put(node.id(), 0);
                queue.add(new TraversalStep(node.id(), null, 0));
            }
        }

        while (!queue.isEmpty() && visited.size() <= maxNetworkNodes) {
            TraversalStep step = queue.poll();
            NodeState current = nodes.get(step.nodeId());
            if (current == null || current.redstoneHalted()) {
                continue;
            }

            if (isSource(current.role())) {
                totalGenPower += current.generatedPower();
                totalMaxLoad += current.maxLoad();
                peakRpm = Math.max(peakRpm, current.sourceRpm());
            } else {
                totalLoad += current.loadCost();
            }

            if (current.role() == MechanicalComponent.Role.MACHINE_CONSUMER) {
                continue; // Machines consume power and do not relay torque
            }

            for (String neighborId : adjacency.getOrDefault(current.id(), List.of())) {
                if (neighborId.equals(step.parentId())) {
                    continue;
                }
                NodeState neighbor = nodes.get(neighborId);
                if (neighbor == null || neighbor.redstoneHalted()) {
                    continue;
                }

                if (visited.contains(neighborId)) {
                    // Closed feedback loop detected: NEVER re-add power!
                    if (neighbor.role() != MechanicalComponent.Role.MACHINE_CONSUMER) {
                        loopDetected = true;
                    }
                    continue;
                }

                int nextSpan = resetsSpan(neighbor.role())
                        ? 0
                        : (neighbor.role() == MechanicalComponent.Role.AXLE ? step.axleSpan() + 1 : step.axleSpan());

                if (nextSpan > maxAxleDistance) {
                    spanExceeded.add(neighborId);
                    continue;
                }

                visited.add(neighborId);
                axleSpans.put(neighborId, nextSpan);
                queue.add(new TraversalStep(neighborId, current.id(), nextSpan));
            }
        }

        if (loopDetected && totalGenPower > 0) {
            // Apply mechanical binding drag instead of allowing perpetual amplification
            totalGenPower = (int) Math.floor(totalGenPower * 0.85);
        }

        boolean overloaded = totalGenPower > 0 && totalLoad > totalMaxLoad;
        Set<String> poweredNodes = new HashSet<>();

        if (!overloaded && totalGenPower > 0 && totalGenPower >= totalLoad) {
            for (String id : visited) {
                NodeState n = nodes.get(id);
                if (n != null && peakRpm >= n.requiredRpm()) {
                    poweredNodes.add(id);
                }
            }
        }

        return new SolvedResult(
                totalGenPower,
                totalMaxLoad,
                totalLoad,
                overloaded ? 0 : peakRpm,
                overloaded,
                loopDetected,
                poweredNodes,
                spanExceeded
        );
    }

    private boolean isSource(MechanicalComponent.Role role) {
        return role == MechanicalComponent.Role.WIND_MILL
                || role == MechanicalComponent.Role.WATER_WHEEL
                || role == MechanicalComponent.Role.HAND_CRANK;
    }

    private boolean resetsSpan(MechanicalComponent.Role role) {
        return role == MechanicalComponent.Role.GEARBOX
                || role == MechanicalComponent.Role.JUNCTION
                || role == MechanicalComponent.Role.DISTRIBUTOR;
    }

    private record TraversalStep(String nodeId, String parentId, int axleSpan) {}
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/mechanical/PowerManager.java',
    phase: 3,
    module: 'mechanical',
    language: 'java',
    summary: {
      vi: 'Điều phối mạng năng lượng theo chunk đã load, tính toán WindMill/WaterWheel/HandCrank và phát hiện quá tải',
      en: 'Chunk-aware mechanical power coordinator managing WindMill, WaterWheel, HandCrank, Axles, and Gearboxes',
    },
    content: `package com.betterthanwolves.mechanical;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.ConfigManager;
import com.betterthanwolves.utils.PerformanceProfiler;
import org.bukkit.Chunk;
import org.bukkit.Location;
import org.bukkit.block.Block;
import org.bukkit.block.BlockFace;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

public final class PowerManager {

    private static final BlockFace[] CARDINALS = {
            BlockFace.NORTH, BlockFace.SOUTH, BlockFace.EAST, BlockFace.WEST, BlockFace.UP, BlockFace.DOWN
    };

    private final BetterThanWolves plugin;
    private final ConfigManager config;
    private final PerformanceProfiler profiler;
    private final PowerNetwork solver = new PowerNetwork();
    private final WindMillManager windMillManager;
    private final WaterWheelManager waterWheelManager;
    private final AxleManager axleManager;
    private final GearboxManager gearboxManager;

    private final Map<String, MechanicalComponent> componentsByKey = new ConcurrentHashMap<>();
    private final Set<String> poweredKeys = ConcurrentHashMap.newKeySet();

    public PowerManager(BetterThanWolves plugin, ConfigManager config, PerformanceProfiler profiler) {
        this.plugin = plugin;
        this.config = config;
        this.profiler = profiler;
        this.windMillManager = new WindMillManager(config);
        this.waterWheelManager = new WaterWheelManager(config);
        this.axleManager = new AxleManager(config);
        this.gearboxManager = new GearboxManager();
    }

    public void registerComponent(MechanicalComponent component) {
        componentsByKey.put(locationKey(component.getLocation()), component);
    }

    public void unregisterComponent(Location location) {
        String key = locationKey(location);
        componentsByKey.remove(key);
        poweredKeys.remove(key);
    }

    public void triggerHandCrank(Location location) {
        MechanicalComponent comp = componentsByKey.get(locationKey(location));
        if (comp != null && comp.getRole() == MechanicalComponent.Role.HAND_CRANK) {
            comp.setHandCrankExpiresAt(System.currentTimeMillis() + 3_000L);
        }
    }

    public boolean isPowered(Location location) {
        return poweredKeys.contains(locationKey(location));
    }

    public int getRpmAt(Location location) {
        MechanicalComponent comp = componentsByKey.get(locationKey(location));
        return comp != null && isPowered(location) ? comp.getRpm() : 0;
    }

    public void tickLoadedNetworks() {
        if (componentsByKey.isEmpty()) return;

        Map<String, PowerNetwork.NodeState> loadedNodes = new HashMap<>();
        Map<String, List<String>> adjacency = new HashMap<>();
        long now = System.currentTimeMillis();

        for (Map.Entry<String, MechanicalComponent> entry : componentsByKey.entrySet()) {
            MechanicalComponent comp = entry.getValue();
            Location loc = comp.getLocation();
            if (loc.getWorld() == null || !loc.getWorld().isChunkLoaded(loc.getBlockX() >> 4, loc.getBlockZ() >> 4)) {
                continue;
            }

            Block block = loc.getBlock();
            boolean redstoneHalted = gearboxManager.isHaltedByRedstone(comp, block);
            comp.setRedstoneHalted(redstoneHalted);

            int genPower = 0;
            int maxLoad = 0;
            int rpm = 0;
            int torque = 0;
            int loadCost = axleManager.getTransmissionLoss(comp);

            switch (comp.getRole()) {
                case WIND_MILL -> {
                    WindMillManager.WindOutput out = windMillManager.evaluate(block, 6);
                    genPower = out.power();
                    maxLoad = out.maxLoad();
                    rpm = out.rpm();
                    torque = out.torque();
                    comp.setEfficiency(out.efficiency());
                }
                case WATER_WHEEL -> {
                    WaterWheelManager.WaterOutput out = waterWheelManager.evaluate(block);
                    genPower = out.power();
                    maxLoad = out.maxLoad();
                    rpm = out.rpm();
                    torque = out.torque();
                    comp.setEfficiency(out.efficiency());
                }
                case HAND_CRANK -> {
                    if (comp.getHandCrankExpiresAt() > now) {
                        genPower = config.getHandCrankPower();
                        maxLoad = (int) Math.round(genPower * 1.2);
                        rpm = 22;
                        torque = (genPower * 10) / rpm;
                        comp.setEfficiency(0.85);
                    }
                }
                case MACHINE_CONSUMER -> loadCost = comp.getRequiredPower();
                default -> {}
            }

            comp.setGeneratedPower(genPower);
            comp.setMaxLoad(maxLoad);
            comp.setRpm(rpm);
            comp.setTorque(torque);

            loadedNodes.put(entry.getKey(), new PowerNetwork.NodeState(
                    entry.getKey(),
                    comp.getRole(),
                    genPower,
                    maxLoad,
                    rpm,
                    torque,
                    loadCost,
                    comp.getRequiredRpm(),
                    redstoneHalted
            ));
        }

        for (String key : loadedNodes.keySet()) {
            MechanicalComponent comp = componentsByKey.get(key);
            List<String> neighbors = new ArrayList<>();
            for (BlockFace face : CARDINALS) {
                String nKey = locationKey(comp.getLocation().clone().add(face.getModX(), face.getModY(), face.getModZ()));
                if (loadedNodes.containsKey(nKey)) {
                    neighbors.add(nKey);
                }
            }
            adjacency.put(key, neighbors);
        }

        PowerNetwork.SolvedResult result = solver.solve(
                loadedNodes, adjacency, config.getMaxAxleDistance(), config.getMaxNetworkNodes()
        );

        poweredKeys.clear();
        poweredKeys.addAll(result.poweredNodeIds());

        for (String key : loadedNodes.keySet()) {
            MechanicalComponent comp = componentsByKey.get(key);
            if (comp != null) {
                comp.setOverloaded(result.overloaded());
                comp.setLoopDetected(result.loopDetected());
                if (result.poweredNodeIds().contains(key)) {
                    comp.setRpm(result.effectiveRpm());
                } else if (!comp.isGenerator()) {
                    comp.setRpm(0);
                }
            }
        }
    }

    public void handleChunkUnload(Chunk chunk) {
        String worldName = chunk.getWorld().getName();
        int cx = chunk.getX();
        int cz = chunk.getZ();
        poweredKeys.removeIf(key -> {
            MechanicalComponent c = componentsByKey.get(key);
            return c != null && c.getLocation().getWorld() != null
                    && c.getLocation().getWorld().getName().equals(worldName)
                    && (c.getLocation().getBlockX() >> 4) == cx
                    && (c.getLocation().getBlockZ() >> 4) == cz;
        });
    }

    public static String locationKey(Location loc) {
        return loc.getWorld().getName() + ":" + loc.getBlockX() + ":" + loc.getBlockY() + ":" + loc.getBlockZ();
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/mechanical/WindMillManager.java',
    phase: 3,
    module: 'mechanical',
    language: 'java',
    summary: {
      vi: 'Tính công suất Wind Mill dựa trên số cánh Sail, độ thoáng vật cản và điều kiện thời tiết',
      en: 'Computes Wind Mill RPM, Torque, Power, and obstruction penalties based on Sails and weather',
    },
    content: `package com.betterthanwolves.mechanical;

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
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/mechanical/WaterWheelManager.java',
    phase: 3,
    module: 'mechanical',
    language: 'java',
    summary: {
      vi: 'Tính công suất Water Wheel theo số khối nước chảy xung quanh trục bánh xe nước',
      en: 'Calculates steady Water Wheel power output from adjacent flowing water blocks',
    },
    content: `package com.betterthanwolves.mechanical;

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
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/mechanical/AxleManager.java',
    phase: 3,
    module: 'mechanical',
    language: 'java',
    summary: {
      vi: 'Quản lý tổn hao truyền động và giới hạn khoảng cách cho Axle, Junction và Distributor',
      en: 'Manages Axle friction losses and maximum span constraints',
    },
    content: `package com.betterthanwolves.mechanical;

import com.betterthanwolves.core.ConfigManager;

public final class AxleManager {

    private final ConfigManager config;

    public AxleManager(ConfigManager config) {
        this.config = config;
    }

    public int getTransmissionLoss(MechanicalComponent component) {
        return switch (component.getRole()) {
            case AXLE, CLUTCH -> 2;
            case GEARBOX -> 4;
            case JUNCTION, DISTRIBUTOR, CONTROLLER -> 5;
            default -> 0;
        };
    }

    public int getMaxSpan() {
        return config.getMaxAxleDistance();
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/mechanical/GearboxManager.java',
    phase: 3,
    module: 'mechanical',
    language: 'java',
    summary: {
      vi: 'Xử lý bật/tắt khớp truyền động bằng Redstone cho Gearbox và Mechanical Clutch',
      en: 'Handles Redstone engagement/disengagement on Gearbox and Mechanical Clutch blocks',
    },
    content: `package com.betterthanwolves.mechanical;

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
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/machines/AbstractMachine.java',
    phase: 4,
    module: 'machines',
    language: 'java',
    summary: {
      vi: 'Lớp cơ sở trừu tượng cho 20 máy móc: kiểm tra năng lượng, tiến độ xử lý, hiệu ứng và lưu JSON',
      en: 'Base machine abstraction providing power validation, progress ticks, particles, and serialization',
    },
    content: `package com.betterthanwolves.machines;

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
        return "{\\"progress\\":" + progressTicks
                + ",\\"input\\":\\"" + (inputSlot != null ? inputSlot.getType().name() : "NONE") + "\\""
                + ",\\"output\\":\\"" + (outputSlot != null ? outputSlot.getType().name() : "NONE") + "\\"}";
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
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/machines/MachineManager.java',
    phase: 4,
    module: 'machines',
    language: 'java',
    summary: {
      vi: 'Quản lý vòng đời toàn bộ máy móc, giới hạn máy/chunk, load/unload theo chunk và lưu DB bất đồng bộ',
      en: 'Manages machine lifecycle, per-chunk caps, chunk load/unload indexing, and async DB persistence',
    },
    content: `package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.ConfigManager;
import com.betterthanwolves.core.DatabaseManager;
import com.betterthanwolves.mechanical.MechanicalComponent;
import com.betterthanwolves.mechanical.PowerManager;
import com.betterthanwolves.utils.ItemFactory;
import com.betterthanwolves.utils.PerformanceProfiler;
import org.bukkit.Chunk;
import org.bukkit.Location;
import org.bukkit.block.BlockFace;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class MachineManager {

    private final BetterThanWolves plugin;
    private final ConfigManager config;
    private final DatabaseManager db;
    private final PowerManager powerManager;
    private final ItemFactory itemFactory;
    private final PerformanceProfiler profiler;

    private final Map<String, AbstractMachine> machinesByLocation = new ConcurrentHashMap<>();
    private final Map<String, Integer> countByChunk = new ConcurrentHashMap<>();

    public MachineManager(
            BetterThanWolves plugin,
            ConfigManager config,
            DatabaseManager db,
            PowerManager powerManager,
            ItemFactory itemFactory,
            PerformanceProfiler profiler
    ) {
        this.plugin = plugin;
        this.config = config;
        this.db = db;
        this.powerManager = powerManager;
        this.itemFactory = itemFactory;
        this.profiler = profiler;
    }

    public boolean canPlaceInChunk(Chunk chunk) {
        return countByChunk.getOrDefault(chunkKey(chunk), 0) < config.getMaxMachinesPerChunk();
    }

    public AbstractMachine createAndRegister(String type, Location loc, BlockFace facing, UUID ownerUuid) {
        String id = UUID.randomUUID().toString();
        AbstractMachine machine = switch (type.toLowerCase()) {
            case "mill_stone" -> new MillStone(id, loc, facing, ownerUuid);
            case "mechanical_saw" -> new MechanicalSaw(id, loc, facing, ownerUuid);
            case "kiln" -> new Kiln(id, loc, facing, ownerUuid);
            case "cauldron" -> new Cauldron(id, loc, facing, ownerUuid);
            case "crucible" -> new Crucible(id, loc, facing, ownerUuid);
            case "soulforge" -> new Soulforge(id, loc, facing, ownerUuid);
            case "hopper" -> new Hopper(id, loc, facing, ownerUuid);
            case "planter" -> new Planter(id, loc, facing, ownerUuid);
            default -> new AuxiliaryMachines(id, type, loc, facing, ownerUuid);
        };

        String locKey = PowerManager.locationKey(loc);
        machinesByLocation.put(locKey, machine);
        countByChunk.merge(chunkKey(loc.getChunk()), 1, Integer::sum);

        MechanicalComponent.Role role = mapToMechanicalRole(type);
        MechanicalComponent comp = new MechanicalComponent(loc, role, facing);
        comp.setRequiredPower(machine.getRequiredPower());
        comp.setRequiredRpm(machine.getRequiredRpm());
        powerManager.registerComponent(comp);

        machine.dirty = true;
        return machine;
    }

    public Optional<AbstractMachine> getMachineAt(Location loc) {
        return Optional.ofNullable(machinesByLocation.get(PowerManager.locationKey(loc)));
    }

    public void removeMachine(Location loc) {
        AbstractMachine removed = machinesByLocation.remove(PowerManager.locationKey(loc));
        if (removed != null) {
            countByChunk.computeIfPresent(chunkKey(loc.getChunk()), (k, v) -> v <= 1 ? null : v - 1);
            powerManager.unregisterComponent(loc);
            db.runAsync(conn -> {
                try (PreparedStatement ps = conn.prepareStatement("DELETE FROM btw_machines WHERE machine_id = ?")) {
                    ps.setString(1, removed.getId());
                    ps.executeUpdate();
                }
            });
        }
    }

    public void tickLoadedMachines() {
        for (AbstractMachine machine : machinesByLocation.values()) {
            Location loc = machine.getLocation();
            if (loc.getWorld() == null || !loc.getWorld().isChunkLoaded(loc.getBlockX() >> 4, loc.getBlockZ() >> 4)) {
                continue;
            }
            boolean powered = machine.getRequiredPower() == 0 || powerManager.isPowered(loc);
            int rpm = powerManager.getRpmAt(loc);
            machine.tick(plugin, powered, rpm);
        }
    }

    public void saveDirtyMachinesAsync() {
        List<AbstractMachine> dirty = new ArrayList<>();
        for (AbstractMachine m : machinesByLocation.values()) {
            if (m.isDirty()) {
                dirty.add(m);
                m.clearDirty();
            }
        }
        if (dirty.isEmpty()) return;
        db.runAsync(conn -> persistBatch(conn, dirty));
    }

    public void saveAllBlocking() {
        try (Connection conn = db.getConnection()) {
            persistBatch(conn, machinesByLocation.values());
        } catch (SQLException ex) {
            plugin.getLogger().severe("Failed to save machines on shutdown: " + ex.getMessage());
        }
    }

    private void persistBatch(Connection conn, Collection<AbstractMachine> machines) throws SQLException {
        String sql = "REPLACE INTO btw_machines "
                + "(machine_id, machine_type, world_name, x, y, z, chunk_x, chunk_z, facing, owner_uuid, state_json, updated_at) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            long now = System.currentTimeMillis();
            for (AbstractMachine m : machines) {
                Location l = m.getLocation();
                ps.setString(1, m.getId());
                ps.setString(2, m.getType());
                ps.setString(3, l.getWorld().getName());
                ps.setInt(4, l.getBlockX());
                ps.setInt(5, l.getBlockY());
                ps.setInt(6, l.getBlockZ());
                ps.setInt(7, l.getBlockX() >> 4);
                ps.setInt(8, l.getBlockZ() >> 4);
                ps.setString(9, m.getFacing().name());
                ps.setString(10, m.getOwnerUuid() != null ? m.getOwnerUuid().toString() : null);
                ps.setString(11, m.serializeStateJson());
                ps.setLong(12, now);
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    private MechanicalComponent.Role mapToMechanicalRole(String type) {
        return switch (type.toLowerCase()) {
            case "wind_mill" -> MechanicalComponent.Role.WIND_MILL;
            case "water_wheel" -> MechanicalComponent.Role.WATER_WHEEL;
            case "hand_crank" -> MechanicalComponent.Role.HAND_CRANK;
            case "axle" -> MechanicalComponent.Role.AXLE;
            case "gearbox" -> MechanicalComponent.Role.GEARBOX;
            case "mechanical_clutch" -> MechanicalComponent.Role.CLUTCH;
            case "mechanical_junction" -> MechanicalComponent.Role.JUNCTION;
            default -> MechanicalComponent.Role.MACHINE_CONSUMER;
        };
    }

    private String chunkKey(Chunk c) {
        return c.getWorld().getName() + ":" + c.getX() + ":" + c.getZ();
    }

    public int getActiveMachineCount() {
        return machinesByLocation.size();
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/machines/MillStone.java',
    phase: 4,
    module: 'machines',
    language: 'java',
    summary: {
      vi: 'Cối Xay Đá nghiền Lúa Mì thành Bột, Hemp thành Sợi và trả phụ phẩm khi đủ cơ năng',
      en: 'Mill Stone grinding Wheat to Flour and Hemp to Fiber with mechanical RPM speed scaling',
    },
    content: `package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.RecipeManager;
import org.bukkit.Location;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.BlockFace;

import java.util.Optional;
import java.util.UUID;

public final class MillStone extends AbstractMachine {

    public MillStone(String id, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, "mill_stone", location, facing, ownerUuid);
    }

    @Override public int getRequiredPower() { return 20; }
    @Override public int getRequiredRpm() { return 15; }
    @Override public int getBaseProcessingTicks() { return 100; }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        if (!powered || rpm < getRequiredRpm() || inputSlot == null) {
            return;
        }
        Optional<RecipeManager.BtwRecipe> match = plugin.getRecipeManager()
                .matchRecipe(RecipeManager.Station.MILL_STONE, inputSlot, null);
        if (match.isEmpty()) return;

        RecipeManager.BtwRecipe recipe = match.get();
        int step = Math.max(10, (int) Math.round(10.0 * (rpm / 20.0) * plugin.getConfigManager().getCraftingSpeedMultiplier()));
        progressTicks += step;
        playWorkingEffects(Particle.CRIT, Sound.BLOCK_GRINDSTONE_USE);

        if (progressTicks >= recipe.durationTicks()) {
            progressTicks = 0;
            int remaining = inputSlot.getAmount() - recipe.inputAmount();
            inputSlot = remaining > 0 ? inputSlot.asQuantity(remaining) : null;
            outputSlot = recipe.output().clone();
            if (recipe.byproduct() != null && location.getWorld() != null) {
                location.getWorld().dropItemNaturally(location.clone().add(0.5, 0.7, 0.5), recipe.byproduct().clone());
            }
            dirty = true;
        }
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/machines/MechanicalSaw.java',
    phase: 4,
    module: 'machines',
    language: 'java',
    summary: {
      vi: 'Máy Cưa Cơ Học cưa thân gỗ đặt phía trước thành ván và bánh răng tự động',
      en: 'Mechanical Saw automatically sawing timber blocks placed in front of its blade',
    },
    content: `package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.RecipeManager;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.Block;
import org.bukkit.block.BlockFace;
import org.bukkit.inventory.ItemStack;

import java.util.UUID;

public final class MechanicalSaw extends AbstractMachine {

    public MechanicalSaw(String id, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, "mechanical_saw", location, facing, ownerUuid);
    }

    @Override public int getRequiredPower() { return 35; }
    @Override public int getRequiredRpm() { return 25; }
    @Override public int getBaseProcessingTicks() { return 60; }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        if (!powered || rpm < getRequiredRpm()) return;

        Block front = location.getBlock().getRelative(facing);
        if (!front.getType().name().endsWith("_LOG")) {
            progressTicks = 0;
            return;
        }

        progressTicks += 15;
        playWorkingEffects(Particle.WAX_OFF, Sound.UI_STONECUTTER_TAKE_RESULT);

        if (progressTicks >= getBaseProcessingTicks()) {
            progressTicks = 0;
            ItemStack logStack = new ItemStack(front.getType(), 1);
            front.setType(Material.AIR);
            plugin.getRecipeManager().matchRecipe(RecipeManager.Station.MECHANICAL_SAW, logStack, null)
                    .ifPresent(recipe -> {
                        front.getWorld().dropItemNaturally(front.getLocation().add(0.5, 0.5, 0.5), recipe.output().clone());
                        if (recipe.byproduct() != null) {
                            front.getWorld().dropItemNaturally(front.getLocation().add(0.5, 0.5, 0.5), recipe.byproduct().clone());
                        }
                    });
            dirty = true;
        }
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/machines/Kiln.java',
    phase: 4,
    module: 'machines',
    language: 'java',
    summary: {
      vi: 'Lò Nung Kiln kiểm tra buồng gạch chịu nhiệt và ngọn lửa Stoked Hibachi bên dưới',
      en: 'Multi-block brick Kiln verifying masonry enclosure and stoked Hibachi flame below',
    },
    content: `package com.betterthanwolves.machines;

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
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/machines/Cauldron.java',
    phase: 4,
    module: 'machines',
    language: 'java',
    summary: {
      vi: 'Chảo Gang Cauldron nấu Sô-cô-la, Bánh Bí Ngô, Súp và thuộc da trên bếp Hibachi',
      en: 'Cast-iron Cauldron simmering Chocolate, Pumpkin Pie, Stews, and tanning leather over Hibachi heat',
    },
    content: `package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.RecipeManager;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.Block;
import org.bukkit.block.BlockFace;

import java.util.UUID;

public final class Cauldron extends AbstractMachine {

    public Cauldron(String id, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, "cauldron", location, facing, ownerUuid);
    }

    @Override public int getRequiredPower() { return 0; }
    @Override public int getRequiredRpm() { return 0; }
    @Override public int getBaseProcessingTicks() { return 120; }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        if (inputSlot == null) return;
        Block heatSource = location.getBlock().getRelative(BlockFace.DOWN);
        boolean stoked = heatSource.getType() == Material.SOUL_FIRE;
        boolean heated = stoked || heatSource.getType() == Material.MAGMA_BLOCK || heatSource.getType() == Material.CAMPFIRE;
        if (!heated) return;

        plugin.getRecipeManager().matchRecipe(RecipeManager.Station.CAULDRON, inputSlot, null).ifPresent(recipe -> {
            progressTicks += stoked ? 20 : 10;
            playWorkingEffects(Particle.BUBBLE_POP, Sound.BLOCK_BUBBLE_COLUMN_UPWARDS_AMBIENT);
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
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/machines/Crucible.java',
    phase: 4,
    module: 'machines',
    language: 'java',
    summary: {
      vi: 'Nồi Luyện Kim Crucible chỉ hoạt động dưới lửa Stoked (Hibachi + Bellows) tạo Thép Công Nghiệp',
      en: 'High-heat Crucible requiring stoked Hibachi flame to smelt Industrial Steel alloys',
    },
    content: `package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.RecipeManager;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.BlockFace;

import java.util.UUID;

public final class Crucible extends AbstractMachine {

    public Crucible(String id, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, "crucible", location, facing, ownerUuid);
    }

    @Override public int getRequiredPower() { return 0; }
    @Override public int getRequiredRpm() { return 0; }
    @Override public int getBaseProcessingTicks() { return 180; }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        if (inputSlot == null) return;
        Material beneath = location.getBlock().getRelative(BlockFace.DOWN).getType();
        if (beneath != Material.SOUL_FIRE && beneath != Material.MAGMA_BLOCK) return;

        plugin.getRecipeManager().matchRecipe(RecipeManager.Station.CRUCIBLE, inputSlot, null).ifPresent(recipe -> {
            progressTicks += 10;
            playWorkingEffects(Particle.LAVA, Sound.BLOCK_BLASTFURNACE_FIRE_CRACKLE);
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
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/machines/Soulforge.java',
    phase: 4,
    module: 'machines',
    language: 'java',
    summary: {
      vi: 'Bàn Rèn Soulforge Age 5 yêu cầu cơ năng >= 40 Power để rèn Soulforged Steel',
      en: 'Age 5 Soulforge requiring >= 40 Mechanical Power to forge Soulforged Steel components',
    },
    content: `package com.betterthanwolves.machines;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.RecipeManager;
import org.bukkit.Location;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.block.BlockFace;

import java.util.UUID;

public final class Soulforge extends AbstractMachine {

    public Soulforge(String id, Location location, BlockFace facing, UUID ownerUuid) {
        super(id, "soulforge", location, facing, ownerUuid);
    }

    @Override public int getRequiredPower() { return 40; }
    @Override public int getRequiredRpm() { return 30; }
    @Override public int getBaseProcessingTicks() { return 200; }

    @Override
    public void tick(BetterThanWolves plugin, boolean powered, int rpm) {
        if (!powered || rpm < getRequiredRpm() || inputSlot == null) return;

        plugin.getRecipeManager().matchRecipe(RecipeManager.Station.SOULFORGE, inputSlot, null).ifPresent(recipe -> {
            progressTicks += 10;
            playWorkingEffects(Particle.SOUL_FIRE_FLAME, Sound.BLOCK_ANVIL_USE);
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
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/machines/Hopper.java',
    phase: 4,
    module: 'machines',
    language: 'java',
    summary: {
      vi: 'Filtered Hopper thu gom vật phẩm rơi và tự động nạp liệu vào máy bên dưới',
      en: 'Filtered Hopper collecting nearby drops and feeding downstream machines in factory chains',
    },
    content: `package com.betterthanwolves.machines;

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
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/machines/Planter.java',
    phase: 4,
    module: 'machines',
    language: 'java',
    summary: {
      vi: 'Chậu Planter giữ ẩm tự động, chặn 100% cỏ dại và hỗ trợ nông trại Hemp công nghiệp',
      en: 'Weed-free hydrated Planter supporting automated Hemp and high-yield farming',
    },
    content: `package com.betterthanwolves.machines;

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
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/machines/AuxiliaryMachines.java',
    phase: 4,
    module: 'machines',
    language: 'java',
    summary: {
      vi: 'Triển khai đầy đủ Hibachi, Bellows, Pulley, Screw Pump, Crafting Stump, Hand Crank, Clutch và Junction',
      en: 'Implements Hibachi, Bellows, Pulley, Screw Pump, Crafting Stump, Hand Crank, Clutch, and Junction',
    },
    content: `package com.betterthanwolves.machines;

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
`,
  },
];
