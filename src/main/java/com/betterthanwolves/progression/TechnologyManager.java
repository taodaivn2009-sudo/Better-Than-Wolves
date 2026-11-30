package com.betterthanwolves.progression;

import com.betterthanwolves.BetterThanWolves;

import java.util.Map;

public final class TechnologyManager {

    private final BetterThanWolves plugin;
    private final AgeManager ageManager;
    private final Map<String, Integer> machineAgeRequirements = Map.ofEntries(
            Map.entry("crafting_stump", 1),
            Map.entry("mill_stone", 2),
            Map.entry("hand_crank", 2),
            Map.entry("hopper", 2),
            Map.entry("planter", 2),
            Map.entry("wind_mill", 3),
            Map.entry("water_wheel", 3),
            Map.entry("axle", 3),
            Map.entry("gearbox", 3),
            Map.entry("mechanical_clutch", 3),
            Map.entry("mechanical_junction", 3),
            Map.entry("mechanical_saw", 3),
            Map.entry("pulley", 3),
            Map.entry("screw_pump", 3),
            Map.entry("kiln", 4),
            Map.entry("hibachi", 4),
            Map.entry("bellows", 4),
            Map.entry("cauldron", 4),
            Map.entry("crucible", 4),
            Map.entry("soulforge", 5)
    );

    public TechnologyManager(BetterThanWolves plugin, AgeManager ageManager) {
        this.plugin = plugin;
        this.ageManager = ageManager;
    }

    public int getRequiredAgeForMachine(String machineId) {
        return machineAgeRequirements.getOrDefault(machineId.toLowerCase(), 1);
    }
}
