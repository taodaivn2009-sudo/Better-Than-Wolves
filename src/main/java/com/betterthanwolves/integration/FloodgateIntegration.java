package com.betterthanwolves.integration;

import com.betterthanwolves.BetterThanWolves;

import java.util.UUID;

public final class FloodgateIntegration {

    private final boolean present;
    private final GeyserIntegration geyser;

    public FloodgateIntegration(BetterThanWolves plugin, GeyserIntegration geyser) {
        this.geyser = geyser;
        this.present = plugin.getServer().getPluginManager().isPluginEnabled("floodgate");
    }

    public boolean isAvailable() {
        return present || geyser.isPresent();
    }

    public boolean isBedrockPlayer(UUID uuid) {
        if (present) {
            try {
                Class<?> apiClass = Class.forName("org.geysermc.floodgate.api.FloodgateApi");
                Object api = apiClass.getMethod("getInstance").invoke(null);
                if ((boolean) apiClass.getMethod("isFloodgatePlayer", UUID.class).invoke(api, uuid)) {
                    return true;
                }
            } catch (Throwable ignored) {
                // Fall back to Geyser check
            }
        }
        return geyser.isBedrockViaGeyser(uuid);
    }
}
