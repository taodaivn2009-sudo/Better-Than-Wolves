package com.betterthanwolves.farming;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.ConfigManager;
import com.betterthanwolves.core.DatabaseManager;
import com.betterthanwolves.utils.ItemFactory;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.block.Block;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public final class CropManager {

    public record CropPlot(String world, int x, int y, int z, String cropType, int stage, int moisture, int soilQuality, boolean weeds) {}

    private final BetterThanWolves plugin;
    private final ConfigManager config;
    private final DatabaseManager db;
    private final HempManager hempManager;
    private final WeedManager weedManager;
    private final IrrigationManager irrigationManager;
    private final Map<String, CropPlot> plots = new ConcurrentHashMap<>();

    public CropManager(BetterThanWolves plugin, ConfigManager config, DatabaseManager db, ItemFactory itemFactory) {
        this.plugin = plugin;
        this.config = config;
        this.db = db;
        this.hempManager = new HempManager(itemFactory);
        this.weedManager = new WeedManager(config);
        this.irrigationManager = new IrrigationManager();
    }

    public void registerCrop(Location loc, String cropType) {
        String key = keyOf(loc);
        plots.put(key, new CropPlot(loc.getWorld().getName(), loc.getBlockX(), loc.getBlockY(), loc.getBlockZ(), cropType, 0, 50, 60, false));
    }

    public void boostPlanterCrop(Location cropLoc, int planterMoisture) {
        String key = keyOf(cropLoc);
        CropPlot plot = plots.get(key);
        if (plot != null) {
            int nextStage = Math.min(8, plot.stage() + 1);
            plots.put(key, new CropPlot(plot.world(), plot.x(), plot.y(), plot.z(), plot.cropType(), nextStage, planterMoisture, 100, false));
        }
    }

    public void tickLoadedCrops() {
        for (Map.Entry<String, CropPlot> entry : plots.entrySet()) {
            CropPlot plot = entry.getValue();
            var world = plugin.getServer().getWorld(plot.world());
            if (world == null || !world.isChunkLoaded(plot.x() >> 4, plot.z() >> 4)) continue;

            Block block = world.getBlockAt(plot.x(), plot.y(), plot.z());
            int light = block.getLightLevel();
            int moisture = irrigationManager.measureMoisture(block);
            boolean protectedByPlanter = block.getRelative(0, -1, 0).getType() == Material.COMPOSTER;

            if (!protectedByPlanter && weedManager.shouldSpawnWeed(moisture)) {
                entry.setValue(new CropPlot(plot.world(), plot.x(), plot.y(), plot.z(), plot.cropType(), plot.stage(), moisture, plot.soilQuality(), true));
                continue;
            }

            if (light >= 9 && moisture >= 30 && !plot.weeds()) {
                int maxStage = "hemp".equals(plot.cropType()) ? 8 : 7;
                if (plot.stage() < maxStage && Math.random() < 0.25 * config.getCropGrowthMultiplier()) {
                    entry.setValue(new CropPlot(plot.world(), plot.x(), plot.y(), plot.z(), plot.cropType(), plot.stage() + 1, moisture, plot.soilQuality(), false));
                }
            }
        }
    }

    public void saveDirtyFarmsAsync() {
        if (plots.isEmpty()) return;
        db.runAsync(this::persistPlots);
    }

    public void saveAllBlocking() {
        try (Connection conn = db.getConnection()) {
            persistPlots(conn);
        } catch (SQLException ex) {
            plugin.getLogger().severe("Failed saving farms: " + ex.getMessage());
        }
    }

    private void persistPlots(Connection conn) throws SQLException {
        String sql = "REPLACE INTO btw_farms (farm_key, world_name, x, y, z, crop_type, stage, moisture, soil_quality, has_weeds, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            long now = System.currentTimeMillis();
            for (Map.Entry<String, CropPlot> e : plots.entrySet()) {
                CropPlot p = e.getValue();
                ps.setString(1, e.getKey());
                ps.setString(2, p.world());
                ps.setInt(3, p.x());
                ps.setInt(4, p.y());
                ps.setInt(5, p.z());
                ps.setString(6, p.cropType());
                ps.setInt(7, p.stage());
                ps.setInt(8, p.moisture());
                ps.setInt(9, p.soilQuality());
                ps.setBoolean(10, p.weeds());
                ps.setLong(11, now);
                ps.addBatch();
            }
            ps.executeBatch();
        }
    }

    public HempManager getHempManager() { return hempManager; }
    private String keyOf(Location l) { return l.getWorld().getName() + ":" + l.getBlockX() + ":" + l.getBlockY() + ":" + l.getBlockZ(); }
}
