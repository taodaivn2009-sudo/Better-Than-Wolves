package com.betterthanwolves.mechanical;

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
