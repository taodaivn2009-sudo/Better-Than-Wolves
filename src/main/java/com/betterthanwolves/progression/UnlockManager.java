package com.betterthanwolves.progression;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.PlayerDataManager;
import org.bukkit.entity.Player;

public final class UnlockManager {

    private final BetterThanWolves plugin;
    private final PlayerDataManager playerData;
    private final AgeManager ageManager;
    private final TechnologyManager techManager;

    public UnlockManager(
            BetterThanWolves plugin,
            PlayerDataManager playerData,
            AgeManager ageManager,
            TechnologyManager techManager
    ) {
        this.plugin = plugin;
        this.playerData = playerData;
        this.ageManager = ageManager;
        this.techManager = techManager;
    }

    public boolean canUseAge(Player player, int requiredAge) {
        return player.hasPermission("btw.admin") || ageManager.getPlayerAge(player).getLevel() >= requiredAge;
    }

    public boolean canPlaceMachine(Player player, String machineId) {
        return canUseAge(player, techManager.getRequiredAgeForMachine(machineId));
    }
}
