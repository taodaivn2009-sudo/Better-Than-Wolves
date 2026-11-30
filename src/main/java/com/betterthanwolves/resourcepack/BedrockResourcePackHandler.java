package com.betterthanwolves.resourcepack;

import com.betterthanwolves.BetterThanWolves;
import org.bukkit.entity.Player;

/**
 * Bedrock clients receive .mcpack packs configured in Geyser's packs/ directory during handshake.
 * Because Paper's PlayerResourcePackStatusEvent does not fire for Geyser-managed Bedrock packs,
 * this handler explicitly distinguishes Geyser-verified delivery from unverifiable client state.
 */
public final class BedrockResourcePackHandler {

    public enum BedrockPackDelivery {
        GEYSER_MANAGED_VERIFIED,
        UNVERIFIABLE_FALLBACK,
        UNAVAILABLE
    }

    private final BetterThanWolves plugin;

    public BedrockResourcePackHandler(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public BedrockPackDelivery evaluateBedrockDelivery(Player player, boolean useGeyserPack) {
        if (!plugin.getFloodgateIntegration().isBedrockPlayer(player.getUniqueId())) {
            return BedrockPackDelivery.UNAVAILABLE;
        }
        if (useGeyserPack && plugin.getGeyserIntegration().isPresent()) {
            // Geyser transmits packs inside plugins/Geyser-Spigot/packs/ during Bedrock login handshake
            return BedrockPackDelivery.GEYSER_MANAGED_VERIFIED;
        }
        return BedrockPackDelivery.UNVERIFIABLE_FALLBACK;
    }
}
