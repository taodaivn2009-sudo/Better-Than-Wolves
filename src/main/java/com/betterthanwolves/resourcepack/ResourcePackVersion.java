package com.betterthanwolves.resourcepack;

import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.UUID;

public record ResourcePackVersion(
        String version,
        String url,
        String sha1Hex,
        boolean required,
        Platform platform
) {
    public enum Platform {
        JAVA,
        BEDROCK
    }

    public UUID deterministicPackUuid() {
        return UUID.nameUUIDFromBytes(("btw-rp:" + platform.name() + ":" + version + ":" + sha1Hex).getBytes(StandardCharsets.UTF_8));
    }

    public boolean hasValidHttpsUrl() {
        return url != null && url.startsWith("https://") && !url.contains("example.com") && url.length() > 16;
    }

    public boolean hasValidSha1() {
        return sha1Hex != null && sha1Hex.matches("^[a-fA-F0-9]{40}$");
    }

    public byte[] sha1Bytes() {
        return hasValidSha1() ? HexFormat.of().parseHex(sha1Hex) : new byte[0];
    }
}
