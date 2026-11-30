package com.betterthanwolves.resourcepack;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.resourcepack.ResourcePackManager.VerificationState;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.player.PlayerResourcePackStatusEvent;

public final class ResourcePackStatusListener implements Listener {

    private final BetterThanWolves plugin;

    public ResourcePackStatusListener(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    @EventHandler(priority = EventPriority.HIGHEST)
    public void onResourcePackStatus(PlayerResourcePackStatusEvent event) {
        Player player = event.getPlayer();
        VerificationState mapped = switch (event.getStatus()) {
            // CRITICAL: ACCEPTED and DOWNLOADED do NOT confirm pack application!
            case ACCEPTED -> VerificationState.ACCEPTED_DOWNLOADING;
            case DOWNLOADED -> VerificationState.DOWNLOADED_APPLYING;
            case SUCCESSFULLY_LOADED -> VerificationState.VERIFIED_LOADED;
            case DECLINED -> VerificationState.DECLINED;
            case FAILED_DOWNLOAD, FAILED_RELOAD -> VerificationState.FAILED_DOWNLOAD;
            case INVALID_URL -> VerificationState.INVALID_URL;
            case DISCARDED -> VerificationState.DISCARDED;
            default -> VerificationState.FAILED_DOWNLOAD;
        };

        plugin.getResourcePackManager().updateState(player.getUniqueId(), mapped);
        plugin.getResourceLobbyManager().handlePackStatusUpdate(player, mapped);
    }
}
