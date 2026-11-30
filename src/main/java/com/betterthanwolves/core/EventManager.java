package com.betterthanwolves.core;

import com.betterthanwolves.BetterThanWolves;
import org.bukkit.event.Listener;

public final class EventManager {

    private final BetterThanWolves plugin;

    public EventManager(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public void register(Listener listener) {
        plugin.getServer().getPluginManager().registerEvents(listener, plugin);
    }
}
