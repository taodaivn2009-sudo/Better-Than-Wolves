package com.betterthanwolves.resourcepack;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.lobby.LobbySession;
import org.bukkit.entity.Player;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class ResourcePackManager {

    public enum VerificationState {
        NOT_SENT,
        SENT_WAITING,
        ACCEPTED_DOWNLOADING,
        DOWNLOADED_APPLYING,
        VERIFIED_LOADED,
        BEDROCK_GEYSER_VERIFIED,
        BEDROCK_UNVERIFIABLE,
        DECLINED,
        FAILED_DOWNLOAD,
        INVALID_URL,
        DISCARDED,
        TIMED_OUT
    }

    private final BetterThanWolves plugin;
    private final JavaResourcePackHandler javaHandler = new JavaResourcePackHandler();
    private final BedrockResourcePackHandler bedrockHandler;
    private final Map<UUID, VerificationState> playerStates = new ConcurrentHashMap<>();
    private final Map<UUID, Integer> retryCounts = new ConcurrentHashMap<>();

    private ResourcePackVersion javaPack;
    private ResourcePackVersion bedrockPack;
    private boolean enabled;
    private boolean bedrockUseGeyserPack;
    private int maxRetries;

    public ResourcePackManager(BetterThanWolves plugin) {
        this.plugin = plugin;
        this.bedrockHandler = new BedrockResourcePackHandler(plugin);
        reload();
    }

    public void reload() {
        var cfg = plugin.getConfig();
        this.enabled = cfg.getBoolean("resource-pack.enabled", true);
        String ver = cfg.getString("resource-pack.version", "1.0.0");
        this.javaPack = new ResourcePackVersion(
                ver,
                cfg.getString("resource-pack.java.url", ""),
                cfg.getString("resource-pack.java.sha1", ""),
                cfg.getBoolean("resource-pack.java.required", true),
                ResourcePackVersion.Platform.JAVA
        );
        this.bedrockUseGeyserPack = cfg.getBoolean("resource-pack.bedrock.use-geyser-pack", true);
        this.bedrockPack = new ResourcePackVersion(
                ver,
                cfg.getString("resource-pack.bedrock.url", ""),
                cfg.getString("resource-pack.bedrock.sha1", ""),
                cfg.getBoolean("resource-pack.bedrock.required", true),
                ResourcePackVersion.Platform.BEDROCK
        );
        this.maxRetries = Math.max(1, cfg.getInt("resource-pack.retry.max-attempts", 3));
    }

    public void dispatchToPlayer(Player player, LobbySession session) {
        UUID uuid = player.getUniqueId();
        if (!enabled) {
            playerStates.put(uuid, VerificationState.VERIFIED_LOADED);
            session.setPackState(VerificationState.VERIFIED_LOADED);
            return;
        }

        if (plugin.getFloodgateIntegration().isBedrockPlayer(uuid)) {
            BedrockResourcePackHandler.BedrockPackDelivery delivery =
                    bedrockHandler.evaluateBedrockDelivery(player, bedrockUseGeyserPack);
            VerificationState state = switch (delivery) {
                case GEYSER_MANAGED_VERIFIED -> VerificationState.BEDROCK_GEYSER_VERIFIED;
                case UNVERIFIABLE_FALLBACK -> VerificationState.BEDROCK_UNVERIFIABLE;
                case UNAVAILABLE -> VerificationState.FAILED_DOWNLOAD;
            };
            playerStates.put(uuid, state);
            session.setPackState(state);
            return;
        }

        if (!javaPack.hasValidHttpsUrl()) {
            playerStates.put(uuid, VerificationState.INVALID_URL);
            session.setPackState(VerificationState.INVALID_URL);
            return;
        }

        boolean sent = javaHandler.sendPack(player, javaPack);
        VerificationState next = sent ? VerificationState.SENT_WAITING : VerificationState.INVALID_URL;
        playerStates.put(uuid, next);
        session.setPackState(next);
    }

    public boolean retryPlayer(Player player, LobbySession session) {
        int used = retryCounts.getOrDefault(player.getUniqueId(), 0);
        if (used >= maxRetries) {
            return false;
        }
        retryCounts.put(player.getUniqueId(), used + 1);
        session.incrementRetries();
        dispatchToPlayer(player, session);
        return true;
    }

    public void updateState(UUID uuid, VerificationState state) {
        playerStates.put(uuid, state);
    }

    public VerificationState getState(UUID uuid) {
        return playerStates.getOrDefault(uuid, VerificationState.NOT_SENT);
    }

    public boolean isConfirmedReady(VerificationState state, boolean requireVerified) {
        if (state == VerificationState.VERIFIED_LOADED || state == VerificationState.BEDROCK_GEYSER_VERIFIED) {
            return true;
        }
        // Only allow unverifiable Bedrock fallback if admin explicitly relaxed verification
        return !requireVerified && state == VerificationState.BEDROCK_UNVERIFIABLE;
    }

    public void clearPlayer(UUID uuid) {
        playerStates.remove(uuid);
        retryCounts.remove(uuid);
    }

    public boolean isEnabled() { return enabled; }
    public ResourcePackVersion getJavaPack() { return javaPack; }
    public ResourcePackVersion getBedrockPack() { return bedrockPack; }
    public int getMaxRetries() { return maxRetries; }
}
