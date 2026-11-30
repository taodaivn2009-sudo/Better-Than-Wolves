package com.betterthanwolves.lobby;

import com.betterthanwolves.BetterThanWolves;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.Location;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.block.BlockBreakEvent;
import org.bukkit.event.block.BlockPlaceEvent;
import org.bukkit.event.entity.EntityDamageByEntityEvent;
import org.bukkit.event.entity.EntityDamageEvent;
import org.bukkit.event.inventory.InventoryClickEvent;
import org.bukkit.event.inventory.InventoryOpenEvent;
import org.bukkit.event.player.PlayerCommandPreprocessEvent;
import org.bukkit.event.player.PlayerDropItemEvent;
import org.bukkit.event.player.PlayerInteractEvent;
import org.bukkit.event.player.PlayerMoveEvent;
import org.bukkit.event.player.PlayerPortalEvent;
import org.bukkit.event.player.PlayerTeleportEvent;

public final class LobbyProtectionListener implements Listener {

    private final BetterThanWolves plugin;
    private final ResourceLobbyManager lobby;

    public LobbyProtectionListener(BetterThanWolves plugin, ResourceLobbyManager lobby) {
        this.plugin = plugin;
        this.lobby = lobby;
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onBreak(BlockBreakEvent event) {
        if (lobby.isInLobby(event.getPlayer().getUniqueId())) event.setCancelled(true);
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onPlace(BlockPlaceEvent event) {
        if (lobby.isInLobby(event.getPlayer().getUniqueId())) event.setCancelled(true);
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onDamage(EntityDamageEvent event) {
        if (event.getEntity() instanceof Player p && lobby.isInLobby(p.getUniqueId())) {
            event.setCancelled(true);
        }
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onDealDamage(EntityDamageByEntityEvent event) {
        if (event.getDamager() instanceof Player p && lobby.isInLobby(p.getUniqueId())) {
            event.setCancelled(true);
        }
    }

    @EventHandler(priority = EventPriority.HIGHEST)
    public void onInteract(PlayerInteractEvent event) {
        if (lobby.isInLobby(event.getPlayer().getUniqueId())) {
            event.setCancelled(true);
            lobby.reopenGui(event.getPlayer());
        }
    }

    @EventHandler(priority = EventPriority.HIGHEST)
    public void onDrop(PlayerDropItemEvent event) {
        if (lobby.isInLobby(event.getPlayer().getUniqueId())) event.setCancelled(true);
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onPortal(PlayerPortalEvent event) {
        if (lobby.isInLobby(event.getPlayer().getUniqueId())) event.setCancelled(true);
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onTeleport(PlayerTeleportEvent event) {
        Player p = event.getPlayer();
        if (lobby.isInLobby(p.getUniqueId()) && !lobby.isAuthorizedTeleport(p.getUniqueId())) {
            event.setCancelled(true);
            p.sendActionBar(Component.text("Khong the dich chuyen khoi Resource Lobby truoc khi xac nhan!", NamedTextColor.RED));
        }
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onMove(PlayerMoveEvent event) {
        Player p = event.getPlayer();
        if (!lobby.isInLobby(p.getUniqueId()) || !lobby.isBlockMovement()) return;
        Location spawn = lobby.getLocationManager().getLobbySpawn();
        if (spawn != null && event.getTo() != null && spawn.getWorld().equals(event.getTo().getWorld())) {
            if (event.getTo().distanceSquared(spawn) > lobby.getLocationManager().getMaxRadius() * lobby.getLocationManager().getMaxRadius()) {
                event.setTo(spawn);
            }
        }
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onCommand(PlayerCommandPreprocessEvent event) {
        Player p = event.getPlayer();
        if (!lobby.isInLobby(p.getUniqueId())) return;
        String msg = event.getMessage().toLowerCase();
        if (msg.startsWith("/btw lobby") && p.hasPermission("btw.lobby.admin")) {
            return;
        }
        event.setCancelled(true);
        p.sendMessage(Component.text("Vui long hoan tat tai Resource Pack va nhan XAC NHAN VAO GAME truoc khi dung lenh.", NamedTextColor.RED));
    }

    @EventHandler(priority = EventPriority.HIGHEST)
    public void onInventoryOpen(InventoryOpenEvent event) {
        if (!(event.getPlayer() instanceof Player p) || !lobby.isInLobby(p.getUniqueId())) return;
        if (!event.getView().title().toString().contains(LobbyGUI.GUI_MARKER)) {
            event.setCancelled(true);
        }
    }

    @EventHandler(priority = EventPriority.HIGHEST)
    public void onInventoryClick(InventoryClickEvent event) {
        if (!(event.getWhoClicked() instanceof Player p) || !lobby.isInLobby(p.getUniqueId())) return;
        event.setCancelled(true);
        if (!event.getView().title().toString().contains(LobbyGUI.GUI_MARKER)) return;
        lobby.handleGuiClick(p, event.getRawSlot());
    }
}
