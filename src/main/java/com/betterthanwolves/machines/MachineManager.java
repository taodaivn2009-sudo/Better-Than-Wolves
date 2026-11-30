package com.betterthanwolves.machines;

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
