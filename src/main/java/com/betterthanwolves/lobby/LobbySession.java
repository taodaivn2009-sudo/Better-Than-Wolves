package com.betterthanwolves.lobby;

import com.betterthanwolves.resourcepack.ResourcePackManager.VerificationState;
import net.kyori.adventure.bossbar.BossBar;
import net.kyori.adventure.text.Component;

import java.util.UUID;

public final class LobbySession {

    private final UUID playerUuid;
    private final boolean bedrockClient;
    private final long enteredAtMillis;
    private VerificationState packState = VerificationState.NOT_SENT;
    private int retries = 0;
    private int declineCount = 0;
    private boolean confirmed = false;
    private BossBar bossBar;

    public LobbySession(UUID playerUuid, boolean bedrockClient) {
        this.playerUuid = playerUuid;
        this.bedrockClient = bedrockClient;
        this.enteredAtMillis = System.currentTimeMillis();
        // Progress stays indeterminate/stage-based (1.0f) — never fake client download %
        this.bossBar = BossBar.bossBar(
                Component.text("BetterThanWolves — Dang tai tai nguyen..."),
                1.0f,
                BossBar.Color.YELLOW,
                BossBar.Overlay.PROGRESS
        );
    }

    public UUID getPlayerUuid() { return playerUuid; }
    public boolean isBedrockClient() { return bedrockClient; }
    public long getEnteredAtMillis() { return enteredAtMillis; }
    public VerificationState getPackState() { return packState; }
    public void setPackState(VerificationState packState) { this.packState = packState; }
    public int getRetries() { return retries; }
    public void incrementRetries() { this.retries++; }
    public int getDeclineCount() { return declineCount; }
    public void incrementDeclineCount() { this.declineCount++; }
    public boolean isConfirmed() { return confirmed; }
    public void setConfirmed(boolean confirmed) { this.confirmed = confirmed; }
    public BossBar getBossBar() { return bossBar; }
}
