package com.betterthanwolves.lobby;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.resourcepack.ResourcePackManager.VerificationState;
import net.kyori.adventure.bossbar.BossBar;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import net.kyori.adventure.title.Title;
import org.bukkit.Bukkit;
import org.bukkit.GameMode;
import org.bukkit.command.CommandSender;
import org.bukkit.configuration.file.FileConfiguration;
import org.bukkit.configuration.file.YamlConfiguration;
import org.bukkit.entity.Player;

import java.io.File;
import java.time.Duration;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class ResourceLobbyManager {

    private final BetterThanWolves plugin;
    private final LobbyLocationManager locationManager;
    private final PlayerReturnManager returnManager;
    private final LobbyGUI lobbyGui;
    private final ConfirmationHandler confirmationHandler;

    private final Map<UUID, LobbySession> activeSessions = new ConcurrentHashMap<>();
    private final Set<UUID> authorizedTeleports = ConcurrentHashMap.newKeySet();

    private File lobbyConfigFile;
    private FileConfiguration lobbyConfig;
    private boolean enabled = true;
    private boolean requireSuccessfulDownload = true;
    private boolean allowSkip = false;
    private boolean kickOnRepeatedDecline = false;
    private boolean blockMovement = true;
    private int timeoutSeconds = 180;

    public ResourceLobbyManager(BetterThanWolves plugin) {
        this.plugin = plugin;
        this.locationManager = new LobbyLocationManager(plugin);
        this.returnManager = new PlayerReturnManager(plugin, plugin.getDatabaseManager());
        this.lobbyGui = new LobbyGUI(plugin);
        this.confirmationHandler = new ConfirmationHandler(plugin);
        reload();
        startTimeoutWatchdog();
    }

    public void reload() {
        this.lobbyConfigFile = new File(plugin.getDataFolder(), "resource-lobby.yml");
        if (!lobbyConfigFile.exists()) {
            plugin.saveResource("resource-lobby.yml", false);
        }
        this.lobbyConfig = YamlConfiguration.loadConfiguration(lobbyConfigFile);
        this.enabled = lobbyConfig.getBoolean("enabled", true);
        this.requireSuccessfulDownload = lobbyConfig.getBoolean("confirmation.require-successful-download", true);
        this.allowSkip = lobbyConfig.getBoolean("confirmation.allow-skip", false);
        this.kickOnRepeatedDecline = lobbyConfig.getBoolean("confirmation.kick-on-repeated-decline", false);
        this.blockMovement = lobbyConfig.getBoolean("security.block-movement", true);
        this.timeoutSeconds = Math.max(30, lobbyConfig.getInt("resource-pack.timeout-seconds", 180));
        this.locationManager.loadFromConfig(lobbyConfig);
    }

    public void enterLobby(Player player) {
        if (!enabled) return;

        UUID uuid = player.getUniqueId();
        String lobbyWorldName = lobbyConfig.getString("lobby.world", "btw_resource_lobby");
        returnManager.captureIfAbsent(player, lobbyWorldName);

        boolean bedrock = plugin.getFloodgateIntegration().isBedrockPlayer(uuid);
        LobbySession session = new LobbySession(uuid, bedrock);
        activeSessions.put(uuid, session);

        authorizedTeleports.add(uuid);
        try {
            if (locationManager.getLobbySpawn() != null) {
                player.teleport(locationManager.getLobbySpawn());
            }
        } finally {
            authorizedTeleports.remove(uuid);
        }

        player.setGameMode(GameMode.ADVENTURE);
        player.showBossBar(session.getBossBar());
        showLoadingPresentation(player);

        // Dispatch Resource Pack after 10 ticks so client finishes world load
        Bukkit.getScheduler().runTaskLater(plugin, () -> {
            if (!player.isOnline() || !activeSessions.containsKey(uuid)) return;
            plugin.getResourcePackManager().dispatchToPlayer(player, session);
            refreshPlayerUi(player, session);
        }, 10L);
    }

    public void handlePackStatusUpdate(Player player, VerificationState state) {
        LobbySession session = activeSessions.get(player.getUniqueId());
        if (session == null) return;
        session.setPackState(state);

        if (state == VerificationState.DECLINED) {
            session.incrementDeclineCount();
            if (kickOnRepeatedDecline && session.getDeclineCount() >= 2) {
                player.kick(Component.text("BetterThanWolves yeu cau Resource Pack de tham gia server.", NamedTextColor.RED));
                return;
            }
        }
        refreshPlayerUi(player, session);
    }

    public void handleGuiClick(Player player, int rawSlot) {
        LobbySession session = activeSessions.get(player.getUniqueId());
        if (session == null) return;

        if (rawSlot == LobbyGUI.SLOT_CONFIRM) {
            boolean ok = confirmationHandler.processConfirmation(player, this, session);
            if (!ok) {
                player.sendActionBar(Component.text("Resource Pack chua san sang! Khong the xac nhan.", NamedTextColor.RED));
            }
        } else if (rawSlot == LobbyGUI.SLOT_RETRY) {
            boolean retried = plugin.getResourcePackManager().retryPlayer(player, session);
            if (!retried) {
                player.sendMessage(Component.text("Da het so lan thu tai lai. Vui long thoat va ket noi lai.", NamedTextColor.RED));
            } else {
                refreshPlayerUi(player, session);
            }
        } else if (rawSlot == LobbyGUI.SLOT_QUIT) {
            player.kick(Component.text("Ban da thoat khoi BetterThanWolves Resource Lobby.", NamedTextColor.YELLOW));
        }
    }

    public void completeSessionAndReturn(Player player) {
        UUID uuid = player.getUniqueId();
        LobbySession removed = activeSessions.remove(uuid);
        if (removed != null) {
            player.hideBossBar(removed.getBossBar());
        }
        player.closeInventory();
        authorizedTeleports.add(uuid);
        try {
            returnManager.restoreAndClear(player, locationManager.getFallbackDestination());
        } finally {
            authorizedTeleports.remove(uuid);
        }
        player.showTitle(Title.title(
                Component.text("CHAO MUNG DEN VOI BETTER THAN WOLVES", NamedTextColor.GOLD),
                Component.text("Vi tri va tien trinh cua ban da duoc khoi phuc an toan.", NamedTextColor.GREEN),
                Title.Times.times(Duration.ofMillis(250), Duration.ofSeconds(2), Duration.ofMillis(500))
        ));
    }

    public boolean adminBypass(CommandSender admin, Player target) {
        if (!activeSessions.containsKey(target.getUniqueId())) return false;
        plugin.getLogger().warning("[AUDIT] Admin '" + admin.getName() + "' executed /btw lobby bypass for player '"
                + target.getName() + "' (" + target.getUniqueId() + ")");
        completeSessionAndReturn(target);
        return true;
    }

    public void handleQuit(UUID uuid) {
        activeSessions.remove(uuid);
        plugin.getResourcePackManager().clearPlayer(uuid);
        // NOTE: btw_lobby_return snapshot stays in DB so reconnecting restores true survival location!
    }

    public void reopenGui(Player player) {
        LobbySession session = activeSessions.get(player.getUniqueId());
        if (session != null) {
            refreshPlayerUi(player, session);
        }
    }

    private void refreshPlayerUi(Player player, LobbySession session) {
        boolean ready = confirmationHandler.canConfirm(session, requireSuccessfulDownload, allowSkip);
        if (ready) {
            session.getBossBar().name(Component.text("RESOURCE READY — Nhan XAC NHAN VAO GAME", NamedTextColor.GREEN));
            session.getBossBar().color(BossBar.Color.GREEN);
            player.sendActionBar(Component.text("Goi tai nguyen da san sang! Nhan XAC NHAN VAO GAME.", NamedTextColor.GREEN));
        } else {
            session.getBossBar().name(Component.text("BetterThanWolves — Trang thai: " + session.getPackState().name(), NamedTextColor.YELLOW));
            session.getBossBar().color(BossBar.Color.YELLOW);
        }
        Bukkit.getScheduler().runTask(plugin, () -> {
            if (player.isOnline() && activeSessions.containsKey(player.getUniqueId())) {
                lobbyGui.open(player, session, ready);
            }
        });
    }

    private void showLoadingPresentation(Player player) {
        player.showTitle(Title.title(
                Component.text("BETTER THAN WOLVES", NamedTextColor.GOLD),
                Component.text("Dang chuan bi the gioi & tai Resource Pack...", NamedTextColor.GRAY),
                Title.Times.times(Duration.ofMillis(200), Duration.ofSeconds(3), Duration.ofMillis(400))
        ));
    }

    private void startTimeoutWatchdog() {
        Bukkit.getScheduler().runTaskTimer(plugin, () -> {
            long now = System.currentTimeMillis();
            long limitMs = timeoutSeconds * 1000L;
            for (LobbySession session : activeSessions.values()) {
                if (confirmationHandler.canConfirm(session, requireSuccessfulDownload, allowSkip)) continue;
                if (now - session.getEnteredAtMillis() > limitMs && session.getPackState() != VerificationState.TIMED_OUT) {
                    session.setPackState(VerificationState.TIMED_OUT);
                    Player p = Bukkit.getPlayer(session.getPlayerUuid());
                    if (p != null && p.isOnline()) {
                        refreshPlayerUi(p, session);
                    }
                }
            }
        }, 100L, 100L);
    }

    public boolean isInLobby(UUID uuid) { return activeSessions.containsKey(uuid); }
    public boolean isAuthorizedTeleport(UUID uuid) { return authorizedTeleports.contains(uuid); }
    public boolean isEnabled() { return enabled; }
    public boolean isRequireSuccessfulDownload() { return requireSuccessfulDownload; }
    public boolean isAllowSkip() { return allowSkip; }
    public boolean isBlockMovement() { return blockMovement; }
    public int getActiveLobbyPlayerCount() { return activeSessions.size(); }
    public LobbyLocationManager getLocationManager() { return locationManager; }
}
