package com.betterthanwolves.integration;

import com.betterthanwolves.BetterThanWolves;

import java.util.UUID;

public final class GeyserIntegration {

    private final boolean present;

    public GeyserIntegration(BetterThanWolves plugin) {
        this.present = plugin.getServer().getPluginManager().isPluginEnabled("Geyser-Spigot");
    }

    public boolean isPresent() {
        return present;
    }

    public boolean isBedrockViaGeyser(UUID uuid) {
        if (!present) return false;
        try {
            Class<?> apiClass = Class.forName("org.geysermc.geyser.api.GeyserApi");
            Object api = apiClass.getMethod("api").invoke(null);
            return (boolean) apiClass.getMethod("isBedrockPlayer", UUID.class).invoke(api, uuid);
        } catch (Throwable ignored) {
            return false;
        }
    }
}
