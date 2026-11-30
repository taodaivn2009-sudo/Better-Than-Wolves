package com.betterthanwolves.mechanical;

import com.betterthanwolves.core.ConfigManager;

public final class AxleManager {

    private final ConfigManager config;

    public AxleManager(ConfigManager config) {
        this.config = config;
    }

    public int getTransmissionLoss(MechanicalComponent component) {
        return switch (component.getRole()) {
            case AXLE, CLUTCH -> 2;
            case GEARBOX -> 4;
            case JUNCTION, DISTRIBUTOR, CONTROLLER -> 5;
            default -> 0;
        };
    }

    public int getMaxSpan() {
        return config.getMaxAxleDistance();
    }
}
