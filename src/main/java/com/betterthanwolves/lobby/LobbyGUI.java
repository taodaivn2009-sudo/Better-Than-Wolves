package com.betterthanwolves.lobby;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.resourcepack.ResourcePackManager.VerificationState;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import net.kyori.adventure.text.format.TextDecoration;
import org.bukkit.Bukkit;
import org.bukkit.Material;
import org.bukkit.entity.Player;
import org.bukkit.inventory.Inventory;
import org.bukkit.inventory.ItemStack;
import org.bukkit.inventory.meta.ItemMeta;

import java.util.List;

public final class LobbyGUI {

    public static final String GUI_MARKER = "BTW Resource Lobby";
    public static final int SLOT_CONFIRM = 13;
    public static final int SLOT_RETRY = 11;
    public static final int SLOT_QUIT = 15;

    private final BetterThanWolves plugin;

    public LobbyGUI(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public void open(Player player, LobbySession session, boolean canConfirm) {
        String title = GUI_MARKER + (session.isBedrockClient() ? " [Touch]" : "");
        Inventory inv = Bukkit.createInventory(null, 27, Component.text(title, NamedTextColor.DARK_GRAY));

        VerificationState state = session.getPackState();

        if (canConfirm) {
            inv.setItem(SLOT_CONFIRM, item(
                    Material.EMERALD_BLOCK,
                    "XAC NHAN VAO GAME",
                    NamedTextColor.GREEN,
                    List.of(
                            "Goi tai nguyen BetterThanWolves da san sang!",
                            "Trang thai: " + state.name(),
                            "Cham de vao the gioi sinh ton va khoi phuc vi tri cu."
                    )
            ));
        } else if (isFailureState(state)) {
            inv.setItem(SLOT_RETRY, item(
                    Material.GOLD_BLOCK,
                    "THU TAI LAI",
                    NamedTextColor.YELLOW,
                    List.of(
                            "Trang thai: " + state.name(),
                            "Lan thu: " + session.getRetries() + "/" + plugin.getResourcePackManager().getMaxRetries(),
                            "Cham de server gui lai Resource Pack."
                    )
            ));
            inv.setItem(SLOT_QUIT, item(
                    Material.REDSTONE_BLOCK,
                    "THOAT SERVER",
                    NamedTextColor.RED,
                    List.of("Ngat ket noi an toan khoi may chu.")
            ));
        } else {
            inv.setItem(SLOT_CONFIRM, item(
                    Material.CLOCK,
                    "DANG TAI TAI NGUYEN...",
                    NamedTextColor.GOLD,
                    List.of(
                            "BETTER THAN WOLVES — RESOURCE LOADING",
                            "Trang thai hien tai: " + state.name(),
                            "Vui long cho client tai va ap dung goi tai nguyen."
                    )
            ));
            inv.setItem(SLOT_RETRY, item(
                    Material.COMPASS,
                    "THU TAI LAI",
                    NamedTextColor.YELLOW,
                    List.of("Gui lai yeu cau tai Resource Pack neu bi cham.")
            ));
        }

        player.openInventory(inv);
    }

    private boolean isFailureState(VerificationState st) {
        return st == VerificationState.DECLINED
                || st == VerificationState.FAILED_DOWNLOAD
                || st == VerificationState.INVALID_URL
                || st == VerificationState.DISCARDED
                || st == VerificationState.TIMED_OUT;
    }

    private ItemStack item(Material mat, String name, NamedTextColor color, List<String> lore) {
        ItemStack stack = new ItemStack(mat);
        ItemMeta meta = stack.getItemMeta();
        if (meta != null) {
            meta.displayName(Component.text(name, color, TextDecoration.BOLD).decoration(TextDecoration.ITALIC, false));
            meta.lore(lore.stream()
                    .map(s -> Component.text(s, NamedTextColor.GRAY).decoration(TextDecoration.ITALIC, false))
                    .toList());
            stack.setItemMeta(meta);
        }
        return stack;
    }
}
