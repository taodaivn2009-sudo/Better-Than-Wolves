package com.betterthanwolves.lobby;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.DatabaseManager;
import org.bukkit.Bukkit;
import org.bukkit.GameMode;
import org.bukkit.Location;
import org.bukkit.World;
import org.bukkit.entity.Player;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class PlayerReturnManager {

    public record ReturnSnapshot(
            UUID playerUuid,
            UUID worldUuid,
            String worldName,
            double x,
            double y,
            double z,
            float yaw,
            float pitch,
            GameMode gameMode,
            double health,
            int foodLevel,
            int expLevel,
            float expProgress,
            boolean firstJoin
    ) {}

    private final BetterThanWolves plugin;
    private final DatabaseManager db;
    private final Map<UUID, ReturnSnapshot> memoryCache = new ConcurrentHashMap<>();

    public PlayerReturnManager(BetterThanWolves plugin, DatabaseManager db) {
        this.plugin = plugin;
        this.db = db;
    }

    public ReturnSnapshot captureIfAbsent(Player player, String lobbyWorldName) {
        Optional<ReturnSnapshot> existing = getOrLoad(player.getUniqueId());
        if (existing.isPresent()) {
            // Player disconnected or server restarted while in lobby — DO NOT overwrite original survival location!
            return existing.get();
        }

        Location loc = player.getLocation();
        boolean firstJoin = !player.hasPlayedBefore();
        boolean alreadyInLobby = loc.getWorld() != null && loc.getWorld().getName().equalsIgnoreCase(lobbyWorldName);

        ReturnSnapshot snapshot = new ReturnSnapshot(
                player.getUniqueId(),
                (!alreadyInLobby && loc.getWorld() != null) ? loc.getWorld().getUID() : new UUID(0L, 0L),
                (!alreadyInLobby && loc.getWorld() != null) ? loc.getWorld().getName() : "",
                loc.getX(),
                loc.getY(),
                loc.getZ(),
                loc.getYaw(),
                loc.getPitch(),
                player.getGameMode(),
                player.getHealth(),
                player.getFoodLevel(),
                player.getLevel(),
                player.getExp(),
                firstJoin || alreadyInLobby
        );

        memoryCache.put(player.getUniqueId(), snapshot);
        persistAsync(snapshot);
        return snapshot;
    }

    public Optional<ReturnSnapshot> getOrLoad(UUID uuid) {
        ReturnSnapshot cached = memoryCache.get(uuid);
        if (cached != null) return Optional.of(cached);

        try (Connection conn = db.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT * FROM btw_lobby_return WHERE player_uuid = ?")) {
            ps.setString(1, uuid.toString());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    ReturnSnapshot loaded = new ReturnSnapshot(
                            uuid,
                            UUID.fromString(rs.getString("world_uuid")),
                            rs.getString("world_name"),
                            rs.getDouble("x"),
                            rs.getDouble("y"),
                            rs.getDouble("z"),
                            rs.getFloat("yaw"),
                            rs.getFloat("pitch"),
                            GameMode.valueOf(rs.getString("gamemode")),
                            rs.getDouble("health"),
                            rs.getInt("food_level"),
                            rs.getInt("exp_level"),
                            rs.getFloat("exp_progress"),
                            rs.getBoolean("first_join")
                    );
                    memoryCache.put(uuid, loaded);
                    return Optional.of(loaded);
                }
            }
        } catch (Exception ex) {
            plugin.getLogger().warning("Could not load lobby return snapshot for " + uuid + ": " + ex.getMessage());
        }
        return Optional.empty();
    }

    public Location resolveReturnLocation(ReturnSnapshot snap, Location fallbackSpawn) {
        if (snap == null || snap.firstJoin()) {
            return fallbackSpawn;
        }
        World targetWorld = Bukkit.getWorld(snap.worldUuid());
        if (targetWorld == null && snap.worldName() != null && !snap.worldName().isBlank()) {
            targetWorld = Bukkit.getWorld(snap.worldName());
        }
        if (targetWorld == null) {
            return fallbackSpawn;
        }
        return new Location(targetWorld, snap.x(), snap.y(), snap.z(), snap.yaw(), snap.pitch());
    }

    public void restoreAndClear(Player player, Location fallbackSpawn) {
        ReturnSnapshot snap = getOrLoad(player.getUniqueId()).orElse(null);
        Location target = resolveReturnLocation(snap, fallbackSpawn);

        if (target != null) {
            player.teleport(target);
        }
        if (snap != null) {
            player.setGameMode(snap.gameMode());
            double maxHp = Math.max(1.0, player.getMaxHealth());
            player.setHealth(Math.max(1.0, Math.min(maxHp, snap.health())));
            player.setFoodLevel(Math.max(0, Math.min(20, snap.foodLevel())));
            player.setLevel(Math.max(0, snap.expLevel()));
            player.setExp(Math.max(0.0f, Math.min(1.0f, snap.expProgress())));
        }

        memoryCache.remove(player.getUniqueId());
        db.runAsync(conn -> {
            try (PreparedStatement ps = conn.prepareStatement("DELETE FROM btw_lobby_return WHERE player_uuid = ?")) {
                ps.setString(1, player.getUniqueId().toString());
                ps.executeUpdate();
            }
        });
    }

    private void persistAsync(ReturnSnapshot s) {
        db.runAsync(conn -> {
            String sql = "REPLACE INTO btw_lobby_return "
                    + "(player_uuid, world_uuid, world_name, x, y, z, yaw, pitch, gamemode, health, food_level, exp_level, exp_progress, first_join, saved_at) "
                    + "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, s.playerUuid().toString());
                ps.setString(2, s.worldUuid().toString());
                ps.setString(3, s.worldName());
                ps.setDouble(4, s.x());
                ps.setDouble(5, s.y());
                ps.setDouble(6, s.z());
                ps.setFloat(7, s.yaw());
                ps.setFloat(8, s.pitch());
                ps.setString(9, s.gameMode().name());
                ps.setDouble(10, s.health());
                ps.setInt(11, s.foodLevel());
                ps.setInt(12, s.expLevel());
                ps.setFloat(13, s.expProgress());
                ps.setBoolean(14, s.firstJoin());
                ps.setLong(15, System.currentTimeMillis());
                ps.executeUpdate();
            }
        });
    }
}
