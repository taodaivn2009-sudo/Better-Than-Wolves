package com.betterthanwolves.lobby;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.resourcepack.ResourcePackManager;
import org.bukkit.entity.Player;

public final class ConfirmationHandler {

    private final BetterThanWolves plugin;

    public ConfirmationHandler(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public boolean canConfirm(LobbySession session, boolean requireDownload, boolean allowSkip) {
        if (session == null) return false;
        if (allowSkip) return true;
        ResourcePackManager rpManager = plugin.getResourcePackManager();
        return rpManager.isConfirmedReady(session.getPackState(), requireDownload);
    }

    public boolean processConfirmation(Player player, ResourceLobbyManager lobbyManager, LobbySession session) {
        if (!canConfirm(session, lobbyManager.isRequireSuccessfulDownload(), lobbyManager.isAllowSkip())) {
            return false;
        }
        session.setConfirmed(true);
        lobbyManager.completeSessionAndReturn(player);
        return true;
    }
}
