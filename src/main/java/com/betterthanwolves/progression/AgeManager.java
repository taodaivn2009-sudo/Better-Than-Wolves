package com.betterthanwolves.progression;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.PlayerDataManager;
import org.bukkit.entity.Player;

import java.util.Map;

public final class AgeManager {

    public enum Age {
        PRIMITIVE(1, "Age 1: Primitive Age"),
        STONE(2, "Age 2: Stone Age"),
        MECHANICAL(3, "Age 3: Mechanical Age"),
        INDUSTRIAL(4, "Age 4: Industrial Age"),
        ADVANCED(5, "Age 5: Advanced Age");

        private final int level;
        private final String displayName;

        Age(int level, String displayName) {
            this.level = level;
            this.displayName = displayName;
        }

        public int getLevel() { return level; }
        public String getDisplayName() { return displayName; }

        public static Age fromLevel(int level) {
            for (Age a : values()) {
                if (a.level == level) return a;
            }
            return PRIMITIVE;
        }
    }

    private final BetterThanWolves plugin;
    private final PlayerDataManager playerData;

    public AgeManager(BetterThanWolves plugin, PlayerDataManager playerData) {
        this.plugin = plugin;
        this.playerData = playerData;
    }

    public Age getPlayerAge(Player player) {
        return Age.fromLevel(playerData.getOrLoad(player).getCurrentAge());
    }

    public boolean unlockAge(Player player, int targetAge) {
        PlayerDataManager.PlayerProfile profile = playerData.getOrLoad(player);
        if (targetAge <= profile.getCurrentAge() || targetAge > 5) {
            return false;
        }
        profile.setCurrentAge(targetAge);
        profile.addUnlockedTech("age" + targetAge + "_" + Age.fromLevel(targetAge).name().toLowerCase());
        playerData.markDirty(player.getUniqueId());
        player.sendMessage(plugin.getConfigManager().getMessage(
                profile.getLocale(),
                "age-unlocked",
                Map.of("age", Age.fromLevel(targetAge).getDisplayName())
        ));
        return true;
    }
}
