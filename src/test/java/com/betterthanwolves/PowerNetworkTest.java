package com.betterthanwolves;

import com.betterthanwolves.mechanical.MechanicalComponent.Role;
import com.betterthanwolves.mechanical.PowerNetwork;
import com.betterthanwolves.mechanical.PowerNetwork.NodeState;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class PowerNetworkTest {

    @Test
    void closedLoopDoesNotGenerateInfiniteEnergy() {
        PowerNetwork solver = new PowerNetwork();
        Map<String, NodeState> nodes = Map.of(
                "wm", new NodeState("wm", Role.WIND_MILL, 100, 120, 40, 25, 0, 0, false),
                "g1", new NodeState("g1", Role.GEARBOX, 0, 0, 0, 0, 4, 0, false),
                "g2", new NodeState("g2", Role.GEARBOX, 0, 0, 0, 0, 4, 0, false),
                "g3", new NodeState("g3", Role.GEARBOX, 0, 0, 0, 0, 4, 0, false),
                "mill", new NodeState("mill", Role.MACHINE_CONSUMER, 0, 0, 0, 0, 20, 15, false)
        );
        Map<String, List<String>> adj = Map.of(
                "wm", List.of("g1"),
                "g1", List.of("wm", "g2", "g3"),
                "g2", List.of("g1", "g3"),
                "g3", List.of("g1", "g2", "mill"),
                "mill", List.of("g3")
        );

        PowerNetwork.SolvedResult result = solver.solve(nodes, adj, 12, 128);
        assertTrue(result.loopDetected(), "Closed gearbox ring must trigger Cycle Guard");
        assertTrue(result.totalGeneratedPower() <= 100, "Energy must never exceed source output");
        assertTrue(result.poweredNodeIds().contains("mill"), "Downstream Mill Stone still runs within capacity");
    }

    @Test
    void excessiveLoadTriggersOverloadProtection() {
        PowerNetwork solver = new PowerNetwork();
        Map<String, NodeState> nodes = Map.of(
                "crank", new NodeState("crank", Role.HAND_CRANK, 25, 30, 22, 11, 0, 0, false),
                "saw1", new NodeState("saw1", Role.MACHINE_CONSUMER, 0, 0, 0, 0, 35, 20, false),
                "saw2", new NodeState("saw2", Role.MACHINE_CONSUMER, 0, 0, 0, 0, 35, 20, false)
        );
        Map<String, List<String>> adj = Map.of(
                "crank", List.of("saw1", "saw2"),
                "saw1", List.of("crank"),
                "saw2", List.of("crank")
        );

        PowerNetwork.SolvedResult result = solver.solve(nodes, adj, 12, 128);
        assertTrue(result.overloaded(), "Two 35-power saws must overload a 25-power Hand Crank");
        assertEquals(0, result.effectiveRpm(), "Overloaded network must stall to 0 RPM");
        assertTrue(result.poweredNodeIds().isEmpty(), "No machine may operate during overload");
    }
}
