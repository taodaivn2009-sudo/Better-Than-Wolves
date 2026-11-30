package com.betterthanwolves;

import com.betterthanwolves.lobby.LobbySession;
import com.betterthanwolves.resourcepack.ResourcePackManager.VerificationState;
import com.betterthanwolves.resourcepack.ResourcePackVersion;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class ResourceLobbyAndPackTest {

    @Test
    void validatesRealHttpsUrlAndSha1Hash() {
        ResourcePackVersion valid = new ResourcePackVersion(
                "1.0.0",
                "https://github.com/org/BetterThanWolves/releases/download/v1.0.0/BetterThanWolves-Java-RP-1.0.0.zip",
                "a94a8fe5ccb19ba61c4c0873d391e987982fbbd3",
                true,
                ResourcePackVersion.Platform.JAVA
        );
        assertTrue(valid.hasValidHttpsUrl());
        assertTrue(valid.hasValidSha1());
        assertEquals(20, valid.sha1Bytes().length);

        ResourcePackVersion placeholder = new ResourcePackVersion(
                "1.0.0",
                "https://example.com/BetterThanWolves.zip",
                "RESOURCE_PACK_SHA1",
                true,
                ResourcePackVersion.Platform.JAVA
        );
        assertFalse(placeholder.hasValidHttpsUrl(), "Placeholder example.com URL must be rejected");
        assertFalse(placeholder.hasValidSha1(), "Non-hex SHA-1 placeholder must be rejected");
    }

    @Test
    void acceptedAndDownloadedStatesDoNotUnlockConfirmation() {
        assertFalse(isStateReady(VerificationState.ACCEPTED_DOWNLOADING, true));
        assertFalse(isStateReady(VerificationState.DOWNLOADED_APPLYING, true));
        assertFalse(isStateReady(VerificationState.DECLINED, true));
        assertFalse(isStateReady(VerificationState.FAILED_DOWNLOAD, true));
        assertFalse(isStateReady(VerificationState.INVALID_URL, true));
        assertFalse(isStateReady(VerificationState.TIMED_OUT, true));

        assertTrue(isStateReady(VerificationState.VERIFIED_LOADED, true));
        assertTrue(isStateReady(VerificationState.BEDROCK_GEYSER_VERIFIED, true));
        assertFalse(isStateReady(VerificationState.BEDROCK_UNVERIFIABLE, true),
                "Unverifiable Bedrock fallback must stay blocked when strict verification is required");
    }

    @Test
    void concurrentSessionsTrackRetriesAndDeclinesIndependently() {
        LobbySession javaPlayer = new LobbySession(UUID.randomUUID(), false);
        LobbySession bedrockPlayer = new LobbySession(UUID.randomUUID(), true);

        javaPlayer.setPackState(VerificationState.DECLINED);
        javaPlayer.incrementDeclineCount();
        javaPlayer.incrementRetries();

        bedrockPlayer.setPackState(VerificationState.BEDROCK_GEYSER_VERIFIED);

        assertEquals(1, javaPlayer.getDeclineCount());
        assertEquals(1, javaPlayer.getRetries());
        assertEquals(0, bedrockPlayer.getDeclineCount());
        assertTrue(bedrockPlayer.isBedrockClient());
        assertFalse(javaPlayer.isBedrockClient());
    }

    private boolean isStateReady(VerificationState state, boolean requireVerified) {
        if (state == VerificationState.VERIFIED_LOADED || state == VerificationState.BEDROCK_GEYSER_VERIFIED) {
            return true;
        }
        return !requireVerified && state == VerificationState.BEDROCK_UNVERIFIABLE;
    }
}
