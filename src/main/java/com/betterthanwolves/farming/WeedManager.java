package com.betterthanwolves.farming;

import com.betterthanwolves.core.ConfigManager;

public final class WeedManager {

    private final ConfigManager config;

    public WeedManager(ConfigManager config) {
        this.config = config;
    }

    public boolean shouldSpawnWeed(int moisture) {
        double base = config.getWeedSpawnRate();
        double adjusted = moisture < 25 ? base * 1.35 : base * 0.75;
        return Math.random() < Math.min(0.30, adjusted);
    }
}
