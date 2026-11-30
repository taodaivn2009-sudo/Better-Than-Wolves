package com.betterthanwolves.quests;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.DatabaseManager;
import com.betterthanwolves.core.PlayerDataManager;
import com.betterthanwolves.progression.AgeManager;
import org.bukkit.entity.Player;

import java.sql.PreparedStatement;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class QuestManager {

    public record QuestDefinition(String id, int age, String title, int target, long xpReward, int unlocksNextAge) {}

    private final BetterThanWolves plugin;
    private final DatabaseManager db;
    private final PlayerDataManager playerData;
    private final AgeManager ageManager;
    private final Map<String, QuestDefinition> definitions = new LinkedHashMap<>();
    private final Map<UUID, Map<String, QuestProgress>> activeProgress = new ConcurrentHashMap<>();

    public QuestManager(BetterThanWolves plugin, DatabaseManager db, PlayerDataManager playerData, AgeManager ageManager) {
        this.plugin = plugin;
        this.db = db;
        this.playerData = playerData;
        this.ageManager = ageManager;
        registerDefaults();
    }

    private void registerDefaults() {
        add(new QuestDefinition("q_age1_wood", 1, "Thu thap 12 go dau tien", 12, 50, 0));
        add(new QuestDefinition("q_age1_stump", 1, "Che tao va dat Crafting Stump", 1, 80, 0));
        add(new QuestDefinition("q_age1_stone", 1, "Khai thac 24 Da Tho -> Mo Age 2", 24, 100, 2));
        add(new QuestDefinition("q_age2_mill", 2, "Nghien 16 Lua Mi bang Mill Stone", 16, 120, 0));
        add(new QuestDefinition("q_age2_hemp", 2, "Thu hoach 24 than Hemp -> Mo Age 3", 24, 140, 3));
        add(new QuestDefinition("q_age3_windmill", 3, "Lap Wind Mill + 4 Sail", 1, 200, 0));
        add(new QuestDefinition("q_age3_saw", 3, "Cua 64 Go bang Mechanical Saw -> Mo Age 4", 64, 240, 4));
        add(new QuestDefinition("q_age4_crucible", 4, "Luyen 16 Thep Cong Nghiep -> Mo Age 5", 16, 350, 5));
        add(new QuestDefinition("q_age5_soulforge", 5, "Che tao Soulforge & Hop Kim Soulforged", 1, 500, 0));
    }

    private void add(QuestDefinition def) {
        definitions.put(def.id(), def);
    }

    public void advanceQuest(Player player, String questId, int amount) {
        QuestDefinition def = definitions.get(questId);
        if (def == null) return;

        Map<String, QuestProgress> map = activeProgress.computeIfAbsent(player.getUniqueId(), u -> new ConcurrentHashMap<>());
        QuestProgress progress = map.computeIfAbsent(questId, id -> new QuestProgress(id, 0, def.target(), false));
        boolean justFinished = progress.increment(amount);

        db.runAsync(conn -> {
            String sql = "REPLACE INTO btw_quests (player_uuid, quest_id, progress, target, completed, completed_at) VALUES (?,?,?,?,?,?)";
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, player.getUniqueId().toString());
                ps.setString(2, questId);
                ps.setInt(3, progress.getProgress());
                ps.setInt(4, progress.getTarget());
                ps.setBoolean(5, progress.isCompleted());
                ps.setLong(6, progress.isCompleted() ? System.currentTimeMillis() : 0L);
                ps.executeUpdate();
            }
        });

        if (justFinished) {
            PlayerDataManager.PlayerProfile profile = playerData.getOrLoad(player);
            profile.addTechXp(def.xpReward());
            playerData.markDirty(player.getUniqueId());
            player.sendMessage(plugin.getConfigManager().getMessage(
                    profile.getLocale(), "quest-completed", Map.of("quest", def.title())
            ));
            if (def.unlocksNextAge() > 0) {
                ageManager.unlockAge(player, def.unlocksNextAge());
            }
        }
    }

    public Map<String, QuestDefinition> getDefinitions() { return definitions; }
}
