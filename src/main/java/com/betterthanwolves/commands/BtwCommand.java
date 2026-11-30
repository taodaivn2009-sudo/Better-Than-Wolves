package com.betterthanwolves.commands;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.PlayerDataManager;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.Bukkit;
import org.bukkit.Material;
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.command.TabCompleter;
import org.bukkit.entity.Player;

import java.util.List;
import java.util.Map;

public final class BtwCommand implements CommandExecutor, TabCompleter {

    private final BetterThanWolves plugin;

    public BtwCommand(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    @Override
    public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (!sender.hasPermission("btw.use")) {
            sender.sendMessage(plugin.getConfigManager().getMessage("vi", "no-permission", Map.of()));
            return true;
        }

        if (args.length == 0 || args[0].equalsIgnoreCase("menu")) {
            if (sender instanceof Player player) {
                plugin.getMainMenu().open(player);
            } else {
                sender.sendMessage(Component.text("BetterThanWolves Paper 26.3 — Console mode active.", NamedTextColor.GOLD));
            }
            return true;
        }

        switch (args[0].toLowerCase()) {
            case "age" -> {
                if (sender instanceof Player p) {
                    var profile = plugin.getPlayerDataManager().getOrLoad(p);
                    p.sendMessage(Component.text("Age hien tai: " + plugin.getAgeManager().getPlayerAge(p).getDisplayName()
                            + " | Tech XP: " + profile.getTechXp(), NamedTextColor.GOLD));
                }
            }
            case "guide" -> sender.sendMessage(Component.text(
                    "Tien trinh: Age 1 (Crafting Stump) -> Age 2 (Mill Stone & Hemp) -> Age 3 (Wind Mill/Water Wheel) -> Age 4 (Kiln/Crucible) -> Age 5 (Soulforge).",
                    NamedTextColor.AQUA
            ));
            case "machines" -> sender.sendMessage(Component.text(
                    "May dang hoat dong tren server: " + plugin.getMachineManager().getActiveMachineCount() + " | 20 loai may kha dung.",
                    NamedTextColor.GREEN
            ));
            case "recipes" -> sender.sendMessage(Component.text(
                    "Su dung Crafting Stump, Mill Stone, Mechanical Saw, Kiln, Cauldron, Crucible va Soulforge de che tao.",
                    NamedTextColor.YELLOW
            ));
            case "quests" -> sender.sendMessage(Component.text(
                    "Tong so nhiem vu he thong: " + plugin.getQuestManager().getDefinitions().size() + " (luu vinh vien qua SQLite/MySQL).",
                    NamedTextColor.GREEN
            ));
            case "stats" -> {
                if (sender instanceof Player p) {
                    var prof = plugin.getPlayerDataManager().getOrLoad(p);
                    p.sendMessage(Component.text("Thong ke san xuat cua " + p.getName() + ": " + prof.getProductionStats(), NamedTextColor.AQUA));
                }
            }
            case "lobby" -> handleLobby(sender, args);
            case "resourcepack" -> handleResourcePack(sender, args);
            case "admin" -> handleAdmin(sender, args);
            default -> sender.sendMessage(Component.text("Dung: /btw <menu|guide|age|machines|recipes|quests|stats|lobby|resourcepack|admin>", NamedTextColor.YELLOW));
        }
        return true;
    }

    private void handleLobby(CommandSender sender, String[] args) {
        if (!sender.hasPermission("btw.lobby.admin") && !sender.hasPermission("btw.admin")) {
            sender.sendMessage(plugin.getConfigManager().getMessage("vi", "no-permission", Map.of()));
            return;
        }
        if (args.length < 2) {
            sender.sendMessage(Component.text("Dung: /btw lobby <setspawn|setdestination|reload|status|bypass <player>>", NamedTextColor.YELLOW));
            return;
        }
        switch (args[1].toLowerCase()) {
            case "setspawn" -> {
                if (sender instanceof Player p) {
                    plugin.getResourceLobbyManager().getLocationManager().setLobbySpawn(p.getLocation());
                    p.sendMessage(Component.text("Da dat vi tri spawn Resource Lobby tai vi tri hien tai.", NamedTextColor.GREEN));
                }
            }
            case "setdestination" -> {
                if (sender instanceof Player p) {
                    plugin.getResourceLobbyManager().getLocationManager().setFallbackDestination(p.getLocation());
                    p.sendMessage(Component.text("Da dat diem dich chuyen dich (destination spawn) tai vi tri hien tai.", NamedTextColor.GREEN));
                }
            }
            case "reload" -> {
                plugin.getResourceLobbyManager().reload();
                sender.sendMessage(Component.text("Da tai lai resource-lobby.yml thanh cong.", NamedTextColor.GREEN));
            }
            case "status" -> sender.sendMessage(Component.text(
                    "Resource Lobby: " + (plugin.getResourceLobbyManager().isEnabled() ? "ON" : "OFF")
                            + " | Dang cho trong sanh: " + plugin.getResourceLobbyManager().getActiveLobbyPlayerCount(),
                    NamedTextColor.AQUA
            ));
            case "bypass" -> {
                if (!sender.hasPermission("btw.lobby.bypass")) {
                    sender.sendMessage(plugin.getConfigManager().getMessage("vi", "no-permission", Map.of()));
                    return;
                }
                if (args.length < 3) {
                    sender.sendMessage(Component.text("Dung: /btw lobby bypass <player>", NamedTextColor.YELLOW));
                    return;
                }
                Player target = Bukkit.getPlayerExact(args[2]);
                if (target != null && plugin.getResourceLobbyManager().adminBypass(sender, target)) {
                    sender.sendMessage(Component.text("Da bypass Resource Lobby cho " + target.getName() + " (da ghi audit log).", NamedTextColor.GOLD));
                } else {
                    sender.sendMessage(Component.text("Nguoi choi khong co mat trong Resource Lobby.", NamedTextColor.RED));
                }
            }
            default -> sender.sendMessage(Component.text("Lenh /btw lobby khong hop le.", NamedTextColor.RED));
        }
    }

    private void handleResourcePack(CommandSender sender, String[] args) {
        if (!sender.hasPermission("btw.resourcepack.admin") && !sender.hasPermission("btw.admin")) {
            sender.sendMessage(plugin.getConfigManager().getMessage("vi", "no-permission", Map.of()));
            return;
        }
        if (args.length < 2) {
            sender.sendMessage(Component.text("Dung: /btw resourcepack <reload|status|resend <player>|version>", NamedTextColor.YELLOW));
            return;
        }
        var rpm = plugin.getResourcePackManager();
        switch (args[1].toLowerCase()) {
            case "reload" -> {
                plugin.getConfigManager().loadAll();
                rpm.reload();
                sender.sendMessage(Component.text("Da tai lai cau hinh Resource Pack Java & Bedrock.", NamedTextColor.GREEN));
            }
            case "status" -> sender.sendMessage(Component.text(
                    "ResourcePack: " + (rpm.isEnabled() ? "ON" : "OFF")
                            + " | Java URL Hop Le: " + rpm.getJavaPack().hasValidHttpsUrl()
                            + " | SHA-1 Hop Le: " + rpm.getJavaPack().hasValidSha1(),
                    NamedTextColor.AQUA
            ));
            case "version" -> sender.sendMessage(Component.text(
                    "Resource Pack v" + rpm.getJavaPack().version() + " | " + plugin.getBuildInfoManager().formatSummary(),
                    NamedTextColor.GOLD
            ));
            case "resend" -> {
                if (args.length >= 3) {
                    Player target = Bukkit.getPlayerExact(args[2]);
                    if (target != null) {
                        plugin.getResourceLobbyManager().enterLobby(target);
                        sender.sendMessage(Component.text("Da gui lai Resource Pack va dua " + target.getName() + " vao sanh cho.", NamedTextColor.GREEN));
                    }
                }
            }
            default -> sender.sendMessage(Component.text("Lenh /btw resourcepack khong hop le.", NamedTextColor.RED));
        }
    }

    private void handleAdmin(CommandSender sender, String[] args) {
        if (!sender.hasPermission("btw.admin")) {
            sender.sendMessage(plugin.getConfigManager().getMessage("vi", "no-permission", Map.of()));
            return;
        }
        if (args.length < 2) {
            sender.sendMessage(Component.text("Dung: /btw admin <give|unlock|reset|reload|machine|debug|backup>", NamedTextColor.YELLOW));
            return;
        }

        switch (args[1].toLowerCase()) {
            case "reload" -> {
                plugin.getConfigManager().loadAll();
                sender.sendMessage(plugin.getConfigManager().getMessage("vi", "reload-success", Map.of()));
            }
            case "backup" -> {
                String path = plugin.getDatabaseManager().createBackup();
                sender.sendMessage(plugin.getConfigManager().getMessage("vi", "backup-success", Map.of("path", path)));
            }
            case "debug" -> sender.sendMessage(Component.text(plugin.getProfiler().formatSummary(), NamedTextColor.AQUA));
            case "unlock" -> {
                if (args.length >= 4) {
                    Player target = Bukkit.getPlayerExact(args[2]);
                    if (target != null) {
                        plugin.getAgeManager().unlockAge(target, Integer.parseInt(args[3]));
                    }
                }
            }
            case "give" -> {
                if (args.length >= 4) {
                    Player target = Bukkit.getPlayerExact(args[2]);
                    if (target != null) {
                        target.getInventory().addItem(plugin.getItemFactory().createMachineItem(
                                args[3], "BTW " + args[3], Material.GRINDSTONE, 10003, 2
                        ));
                    }
                }
            }
            case "reset" -> {
                if (args.length >= 3) {
                    Player target = Bukkit.getPlayerExact(args[2]);
                    if (target != null) {
                        PlayerDataManager.PlayerProfile p = plugin.getPlayerDataManager().getOrLoad(target);
                        p.setCurrentAge(1);
                        p.setTechXp(0);
                        plugin.getPlayerDataManager().markDirty(target.getUniqueId());
                        sender.sendMessage(Component.text("Da dat lai tien trinh cho " + target.getName(), NamedTextColor.GREEN));
                    }
                }
            }
            case "machine" -> sender.sendMessage(Component.text("Active machines: " + plugin.getMachineManager().getActiveMachineCount(), NamedTextColor.GOLD));
            default -> sender.sendMessage(Component.text("Lenh admin khong hop le.", NamedTextColor.RED));
        }
    }

    @Override
    public List<String> onTabComplete(CommandSender sender, Command command, String alias, String[] args) {
        if (args.length == 1) {
            return List.of("menu", "guide", "age", "machines", "recipes", "quests", "stats", "lobby", "resourcepack", "admin");
        }
        if (args.length == 2 && "lobby".equalsIgnoreCase(args[0]) && sender.hasPermission("btw.lobby.admin")) {
            return List.of("setspawn", "setdestination", "reload", "status", "bypass");
        }
        if (args.length == 2 && "resourcepack".equalsIgnoreCase(args[0]) && sender.hasPermission("btw.resourcepack.admin")) {
            return List.of("reload", "status", "resend", "version");
        }
        if (args.length == 2 && "admin".equalsIgnoreCase(args[0]) && sender.hasPermission("btw.admin")) {
            return List.of("give", "unlock", "reset", "reload", "machine", "debug", "backup");
        }
        return List.of();
    }
}
