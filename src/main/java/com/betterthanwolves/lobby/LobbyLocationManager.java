package com.betterthanwolves.lobby;

import com.betterthanwolves.BetterThanWolves;
import org.bukkit.Bukkit;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.World;
import org.bukkit.WorldCreator;
import org.bukkit.WorldType;
import org.bukkit.configuration.file.FileConfiguration;

public final class LobbyLocationManager {

    private final BetterThanWolves plugin;
    private Location lobbySpawn;
    private Location fallbackDestination;
    private double maxRadius = 18.0;

    public LobbyLocationManager(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public void loadFromConfig(FileConfiguration cfg) {
        String lobbyWorldName = cfg.getString("lobby.world", "btw_resource_lobby");
        World lobbyWorld = Bukkit.getWorld(lobbyWorldName);
        if (lobbyWorld == null) {
            WorldCreator creator = new WorldCreator(lobbyWorldName);
            creator.type(WorldType.FLAT);
            creator.generateStructures(false);
            lobbyWorld = creator.createWorld();
        }
        double x = cfg.getDouble("lobby.x", 0.5);
        double y = cfg.getDouble("lobby.y", 80.0);
        double z = cfg.getDouble("lobby.z", 0.5);
        float yaw = (float) cfg.getDouble("lobby.yaw", 0.0);
        float pitch = (float) cfg.getDouble("lobby.pitch", 0.0);
        this.maxRadius = cfg.getDouble("lobby.max-radius", 18.0);

        if (lobbyWorld != null) {
            this.lobbySpawn = new Location(lobbyWorld, x, y, z, yaw, pitch);
            ensureMedievalMechanicalPlatform(lobbyWorld, (int) Math.floor(x), (int) Math.floor(y) - 1, (int) Math.floor(z));
        }

        String destName = cfg.getString("destination.world", "world");
        World destWorld = Bukkit.getWorld(destName);
        if (destWorld == null && !Bukkit.getWorlds().isEmpty()) {
            destWorld = Bukkit.getWorlds().getFirst();
        }
        this.fallbackDestination = destWorld != null ? destWorld.getSpawnLocation() : lobbySpawn;
    }

    private void ensureMedievalMechanicalPlatform(World world, int cx, int cy, int cz) {
        if (!world.getBlockAt(cx, cy, cz).getType().isAir()) {
            return; // Respect custom admin-built lobby
        }
        for (int dx = -6; dx <= 6; dx++) {
            for (int dz = -6; dz <= 6; dz++) {
                boolean border = Math.abs(dx) == 6 || Math.abs(dz) == 6;
                world.getBlockAt(cx + dx, cy, cz + dz).setType(border ? Material.SPRUCE_PLANKS : Material.STONE_BRICKS);
                if (border && (Math.abs(dx) == 6 && Math.abs(dz) == 6)) {
                    for (int h = 1; h <= 4; h++) {
                        world.getBlockAt(cx + dx, cy + h, cz + dz).setType(Material.OAK_LOG);
                    }
                    world.getBlockAt(cx + dx, cy + 5, cz + dz).setType(Material.LANTERN);
                }
            }
        }
        // Decorative wooden mill gear & rails centerpiece behind player spawn
        world.getBlockAt(cx, cy + 1, cz - 4).setType(Material.GRINDSTONE);
        world.getBlockAt(cx - 1, cy + 1, cz - 4).setType(Material.OAK_FENCE);
        world.getBlockAt(cx + 1, cy + 1, cz - 4).setType(Material.OAK_FENCE);
        world.getBlockAt(cx - 2, cy + 1, cz - 2).setType(Material.RAIL);
        world.getBlockAt(cx + 2, cy + 1, cz - 2).setType(Material.RAIL);
    }

    public Location getLobbySpawn() { return lobbySpawn; }
    public void setLobbySpawn(Location loc) { this.lobbySpawn = loc.clone(); }
    public Location getFallbackDestination() { return fallbackDestination; }
    public void setFallbackDestination(Location loc) { this.fallbackDestination = loc.clone(); }
    public double getMaxRadius() { return maxRadius; }
}
