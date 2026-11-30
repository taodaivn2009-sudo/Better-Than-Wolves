package com.betterthanwolves.core;

import com.betterthanwolves.BetterThanWolves;
import org.bukkit.entity.Player;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

public final class PlayerDataManager {

    private final BetterThanWolves plugin;
    private final DatabaseManager db;
    private final Map<UUID, PlayerProfile> cache = new ConcurrentHashMap<>();
    private final Set<UUID> dirtyPlayers = ConcurrentHashMap.newKeySet();

    public PlayerDataManager(BetterThanWolves plugin, DatabaseManager db) {
        this.plugin = plugin;
        this.db = db;
    }

    public PlayerProfile getOrLoad(Player player) {
        return cache.computeIfAbsent(player.getUniqueId(), uuid -> loadProfile(uuid, player.getName()));
    }

    public PlayerProfile getIfLoaded(UUID uuid) {
        return cache.get(uuid);
    }

    public void markDirty(UUID uuid) {
        dirtyPlayers.add(uuid);
    }

    private PlayerProfile loadProfile(UUID uuid, String name) {
        PlayerProfile profile = new PlayerProfile(uuid, name, plugin.getConfigManager().getDefaultLanguage());
        try (Connection conn = db.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT * FROM btw_players WHERE player_uuid = ?")) {
            ps.setString(1, uuid.toString());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    profile.setCurrentAge(Math.max(1, rs.getInt("current_age")));
                    profile.setTechXp(rs.getLong("tech_xp"));
                    profile.setLocale(rs.getString("locale"));
                    String unlockedRaw = rs.getString("unlocked_techs");
                    if (unlockedRaw != null && !unlockedRaw.isBlank()) {
                        Arrays.stream(unlockedRaw.split(","))
                                .filter(s -> !s.isBlank())
                                .forEach(profile::addUnlockedTech);
                    }
                    String statsRaw = rs.getString("production_stats");
                    if (statsRaw != null && !statsRaw.isBlank()) {
                        for (String token : statsRaw.split(";")) {
                            String[] pair = token.split("=");
                            if (pair.length == 2) {
                                profile.setStat(pair[0], Long.parseLong(pair[1]));
                            }
                        }
                    }
                } else {
                    profile.addUnlockedTech("age1_primitive");
                    dirtyPlayers.add(uuid);
                }
            }
        } catch (SQLException ex) {
            plugin.getLogger().severe("Failed to load player profile " + uuid + ": " + ex.getMessage());
        }
        return profile;
    }

    public void flushAllDirtyAsync() {
        Set<UUID> snapshot = new HashSet<>(dirtyPlayers);
        dirtyPlayers.removeAll(snapshot);
        if (snapshot.isEmpty()) return;

        db.runAsync(conn -> {
            for (UUID uuid : snapshot) {
                PlayerProfile profile = cache.get(uuid);
                if (profile != null) {
                    upsert(conn, profile);
                }
            }
        });
    }

    public void flushAllBlocking() {
        try (Connection conn = db.getConnection()) {
            for (PlayerProfile profile : cache.values()) {
                upsert(conn, profile);
            }
        } catch (SQLException ex) {
            plugin.getLogger().severe("Failed to flush player profiles on shutdown: " + ex.getMessage());
        }
    }

    private void upsert(Connection conn, PlayerProfile p) throws SQLException {
        String sql = "REPLACE INTO btw_players "
                + "(player_uuid, player_name, current_age, tech_xp, unlocked_techs, production_stats, locale, bedrock_client, last_seen) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, p.getUuid().toString());
            ps.setString(2, p.getName());
            ps.setInt(3, p.getCurrentAge());
            ps.setLong(4, p.getTechXp());
            ps.setString(5, String.join(",", p.getUnlockedTechs()));
            String stats = p.getProductionStats().entrySet().stream()
                    .map(e -> e.getKey() + "=" + e.getValue())
                    .collect(Collectors.joining(";"));
            ps.setString(6, stats);
            ps.setString(7, p.getLocale());
            ps.setBoolean(8, p.isBedrockClient());
            ps.setLong(9, System.currentTimeMillis());
            ps.executeUpdate();
        }
    }

    public void unload(UUID uuid) {
        PlayerProfile removed = cache.remove(uuid);
        dirtyPlayers.remove(uuid);
        if (removed != null) {
            db.runAsync(conn -> upsert(conn, removed));
        }
    }

    public static final class PlayerProfile {
        private final UUID uuid;
        private final String name;
        private int currentAge = 1;
        private long techXp = 0L;
        private String locale;
        private boolean bedrockClient = false;
        private final Set<String> unlockedTechs = new HashSet<>();
        private final Map<String, Long> productionStats = new HashMap<>();

        public PlayerProfile(UUID uuid, String name, String locale) {
            this.uuid = uuid;
            this.name = name;
            this.locale = locale;
            this.unlockedTechs.add("age1_primitive");
        }

        public UUID getUuid() { return uuid; }
        public String getName() { return name; }
        public int getCurrentAge() { return currentAge; }
        public void setCurrentAge(int age) { this.currentAge = Math.max(1, Math.min(5, age)); }
        public long getTechXp() { return techXp; }
        public void addTechXp(long amount) { this.techXp = Math.max(0L, this.techXp + amount); }
        public void setTechXp(long xp) { this.techXp = Math.max(0L, xp); }
        public String getLocale() { return locale; }
        public void setLocale(String locale) { this.locale = locale; }
        public boolean isBedrockClient() { return bedrockClient; }
        public void setBedrockClient(boolean bedrockClient) { this.bedrockClient = bedrockClient; }
        public Set<String> getUnlockedTechs() { return Collections.unmodifiableSet(unlockedTechs); }
        public void addUnlockedTech(String key) { unlockedTechs.add(key); }
        public boolean hasTech(String key) { return unlockedTechs.contains(key); }
        public Map<String, Long> getProductionStats() { return Collections.unmodifiableMap(productionStats); }
        public void incrementStat(String key, long delta) { productionStats.merge(key, delta, Long::sum); }
        public void setStat(String key, long value) { productionStats.put(key, value); }
    }
}
