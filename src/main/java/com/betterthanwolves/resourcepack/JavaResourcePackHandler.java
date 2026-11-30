package com.betterthanwolves.resourcepack;

import net.kyori.adventure.resource.ResourcePackInfo;
import net.kyori.adventure.resource.ResourcePackRequest;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.entity.Player;

import java.net.URI;

public final class JavaResourcePackHandler {

    public boolean sendPack(Player player, ResourcePackVersion pack) {
        if (pack.url() == null || pack.url().isBlank()) {
            return false;
        }
        try {
            ResourcePackInfo info = ResourcePackInfo.resourcePackInfo()
                    .id(pack.deterministicPackUuid())
                    .uri(URI.create(pack.url()))
                    .hash(pack.hasValidSha1() ? pack.sha1Hex() : "")
                    .build();

            Component prompt = Component.text(
                    "BetterThanWolves v" + pack.version() + " — Vui long dong y tai Resource Pack de hien thi may moc va vao the gioi.",
                    NamedTextColor.GOLD
            );

            // We handle required enforcement inside ResourceLobby rather than instant server kick
            ResourcePackRequest request = ResourcePackRequest.resourcePackRequest()
                    .packs(info)
                    .prompt(prompt)
                    .replace(true)
                    .required(false)
                    .build();

            player.sendResourcePacks(request);
            return true;
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
