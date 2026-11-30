package com.betterthanwolves.gui;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.PlayerDataManager;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.Bukkit;
import org.bukkit.Material;
import org.bukkit.entity.Player;
import org.bukkit.inventory.Inventory;
import org.bukkit.inventory.ItemStack;
import org.bukkit.inventory.meta.ItemMeta;

import java.util.List;

public final class MainMenu {

    public static final String TITLE_PREFIX = "BetterThanWolves";
    private final BetterThanWolves plugin;

    public MainMenu(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public void open(Player player) {
        PlayerDataManager.PlayerProfile profile = plugin.getPlayerDataManager().getOrLoad(player);
        boolean isBedrock = plugin.getFloodgateIntegration().isBedrockPlayer(player.getUniqueId());
        String title = TITLE_PREFIX + (isBedrock ? " [Touch]" : " — Menu");
        Inventory inv = Bukkit.createInventory(null, 27, Component.text(title, NamedTextColor.DARK_GRAY));

        inv.setItem(10, button(Material.OAK_LOG, "Tien Trinh 5 Age", List.of("Age hien tai: " + profile.getCurrentAge(), "Cham de mo /btw age")));
        inv.setItem(12, button(Material.GRINDSTONE, "May Moc & Nang Luong", List.of("20 may co hoc & luyen kim", "Cham de mo /btw machines")));
        inv.setItem(14, button(Material.CRAFTING_TABLE, "Cong Thuc Che Tao", List.of("Che tao nhieu cong doan", "Cham de mo /btw recipes")));
        inv.setItem(16, button(Material.WRITABLE_BOOK, "Nhiem Vu & Phan Thuong", List.of("Luu tien trinh vinh vien", "Cham de mo /btw quests")));
        inv.setItem(22, button(Material.BARRIER, "Dong Menu", List.of("Nut xac nhan 1-cham cho Bedrock")));

        player.openInventory(inv);
    }

    private ItemStack button(Material mat, String name, List<String> lore) {
        ItemStack stack = new ItemStack(mat);
        ItemMeta meta = stack.getItemMeta();
        if (meta != null) {
            meta.displayName(Component.text(name, NamedTextColor.GOLD));
            meta.lore(lore.stream().map(s -> Component.text(s, NamedTextColor.GRAY)).toList());
            stack.setItemMeta(meta);
        }
        return stack;
    }
}
