package com.betterthanwolves.listeners;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.PlayerDataManager;
import com.betterthanwolves.gui.MainMenu;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.block.BlockBreakEvent;
import org.bukkit.event.block.BlockPlaceEvent;
import org.bukkit.event.inventory.InventoryClickEvent;
import org.bukkit.event.inventory.PrepareItemCraftEvent;
import org.bukkit.event.player.PlayerItemConsumeEvent;
import org.bukkit.event.player.PlayerJoinEvent;
import org.bukkit.event.player.PlayerQuitEvent;
import org.bukkit.event.player.PlayerRespawnEvent;
import org.bukkit.event.entity.PlayerDeathEvent;
import org.bukkit.event.world.ChunkUnloadEvent;

import java.util.Map;

public final class PluginListeners implements Listener {

    private final BetterThanWolves plugin;

    public PluginListeners(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    @EventHandler
    public void onJoin(PlayerJoinEvent event) {
        Player player = event.getPlayer();
        PlayerDataManager.PlayerProfile profile = plugin.getPlayerDataManager().getOrLoad(player);
        boolean bedrock = plugin.getFloodgateIntegration().isBedrockPlayer(player.getUniqueId());
        profile.setBedrockClient(bedrock);
        if (bedrock && plugin.getConfigManager().isBedrockCompatibilityEnabled()) {
            player.sendMessage(plugin.getConfigManager().getMessage(profile.getLocale(), "bedrock-detected", Map.of()));
        }
        if (plugin.getResourceLobbyManager().isEnabled()) {
            plugin.getResourceLobbyManager().enterLobby(player);
        }
    }

    @EventHandler
    public void onQuit(PlayerQuitEvent event) {
        plugin.getResourceLobbyManager().handleQuit(event.getPlayer().getUniqueId());
        plugin.getPlayerDataManager().unload(event.getPlayer().getUniqueId());
    }

    @EventHandler(priority = EventPriority.HIGH)
    public void onPlayerDeath(PlayerDeathEvent event) {
        // Non-Hardcore Survival Contract: NEVER wipe Age, quests, unlocks, or account!
        if (plugin.getConfigManager().isKeepInventoryEnabled()) {
            event.setKeepInventory(true);
            event.getDrops().clear();
            event.setKeepLevel(true);
            event.setDroppedExp(0);
        }
    }

    @EventHandler
    public void onPlayerRespawn(PlayerRespawnEvent event) {
        Player player = event.getPlayer();
        PlayerDataManager.PlayerProfile profile = plugin.getPlayerDataManager().getOrLoad(player);
        player.sendMessage(plugin.getConfigManager().getMessage(profile.getLocale(), "death-preserved", Map.of()));
    }

    @EventHandler(ignoreCancelled = true)
    public void onMachinePlace(BlockPlaceEvent event) {
        plugin.getItemFactory().getCustomItemId(event.getItemInHand()).ifPresent(id -> {
            if (!id.startsWith("machine:")) return;
            String machineType = id.substring("machine:".length());
            Player player = event.getPlayer();
            if (!plugin.getUnlockManager().canPlaceMachine(player, machineType)) {
                event.setCancelled(true);
                int reqAge = plugin.getTechnologyManager().getRequiredAgeForMachine(machineType);
                player.sendMessage(plugin.getConfigManager().getMessage("vi", "age-locked", Map.of("age", "Age " + reqAge)));
                return;
            }
            if (!plugin.getMachineManager().canPlaceInChunk(event.getBlockPlaced().getChunk())) {
                event.setCancelled(true);
                player.sendMessage(plugin.getConfigManager().getMessage(
                        "vi", "machine-chunk-limit", Map.of("limit", String.valueOf(plugin.getConfigManager().getMaxMachinesPerChunk()))
                ));
                return;
            }
            plugin.getMachineManager().createAndRegister(machineType, event.getBlockPlaced().getLocation(), player.getFacing().getOppositeFace(), player.getUniqueId());
            player.sendMessage(plugin.getConfigManager().getMessage("vi", "machine-placed", Map.of("machine", machineType)));
        });
    }

    @EventHandler(ignoreCancelled = true)
    public void onMachineBreak(BlockBreakEvent event) {
        plugin.getMachineManager().removeMachine(event.getBlock().getLocation());
    }

    @EventHandler
    public void onPrepareCraft(PrepareItemCraftEvent event) {
        if (event.getInventory().getResult() == null) return;
        if (plugin.getRecipeManager().isVanillaCraftingBlocked(event.getInventory().getResult().getType())) {
            event.getInventory().setResult(null);
        }
    }

    @EventHandler
    public void onConsumeFood(PlayerItemConsumeEvent event) {
        plugin.getFoodManager().handleConsume(event.getPlayer(), event.getItem());
    }

    @EventHandler
    public void onInventoryClick(InventoryClickEvent event) {
        if (event.getView().title().toString().contains(MainMenu.TITLE_PREFIX)) {
            event.setCancelled(true);
            if (event.getWhoClicked() instanceof Player player && event.getRawSlot() == 22) {
                player.closeInventory();
            }
        }
    }

    @EventHandler
    public void onChunkUnload(ChunkUnloadEvent event) {
        plugin.getPowerManager().handleChunkUnload(event.getChunk());
    }
}
