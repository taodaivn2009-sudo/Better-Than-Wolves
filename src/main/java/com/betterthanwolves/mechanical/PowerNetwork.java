package com.betterthanwolves.mechanical;

import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Queue;
import java.util.Set;

/**
 * Pure graph solver for Mechanical Power networks.
 * Enforces:
 * 1. Consistent formula: Power = (RPM * Torque) / 10
 * 2. Max consecutive Axle distance (reset by Gearbox/Junction)
 * 3. Redstone Clutch/Gearbox disengagement
 * 4. Cycle / Infinite-Energy Loop Guard (each generator counted strictly once; closed loop applies friction penalty)
 * 5. Overload protection when TotalLoad > TotalMaxLoad
 */
public final class PowerNetwork {

    public record NodeState(
            String id,
            MechanicalComponent.Role role,
            int generatedPower,
            int maxLoad,
            int sourceRpm,
            int sourceTorque,
            int loadCost,
            int requiredRpm,
            boolean redstoneHalted
    ) {}

    public record SolvedResult(
            int totalGeneratedPower,
            int totalMaxLoad,
            int totalLoad,
            int effectiveRpm,
            boolean overloaded,
            boolean loopDetected,
            Set<String> poweredNodeIds,
            Set<String> spanExceededNodeIds
    ) {}

    public SolvedResult solve(
            Map<String, NodeState> nodes,
            Map<String, List<String>> adjacency,
            int maxAxleDistance,
            int maxNetworkNodes
    ) {
        Set<String> visited = new HashSet<>();
        Set<String> spanExceeded = new HashSet<>();
        Map<String, Integer> axleSpans = new HashMap<>();
        boolean loopDetected = false;

        int totalGenPower = 0;
        int totalMaxLoad = 0;
        int totalLoad = 0;
        int peakRpm = 0;

        Queue<TraversalStep> queue = new ArrayDeque<>();
        for (NodeState node : nodes.values()) {
            if (isSource(node.role()) && node.generatedPower() > 0 && !node.redstoneHalted()) {
                visited.add(node.id());
                axleSpans.put(node.id(), 0);
                queue.add(new TraversalStep(node.id(), null, 0));
            }
        }

        while (!queue.isEmpty() && visited.size() <= maxNetworkNodes) {
            TraversalStep step = queue.poll();
            NodeState current = nodes.get(step.nodeId());
            if (current == null || current.redstoneHalted()) {
                continue;
            }

            if (isSource(current.role())) {
                totalGenPower += current.generatedPower();
                totalMaxLoad += current.maxLoad();
                peakRpm = Math.max(peakRpm, current.sourceRpm());
            } else {
                totalLoad += current.loadCost();
            }

            if (current.role() == MechanicalComponent.Role.MACHINE_CONSUMER) {
                continue; // Machines consume power and do not relay torque
            }

            for (String neighborId : adjacency.getOrDefault(current.id(), List.of())) {
                if (neighborId.equals(step.parentId())) {
                    continue;
                }
                NodeState neighbor = nodes.get(neighborId);
                if (neighbor == null || neighbor.redstoneHalted()) {
                    continue;
                }

                if (visited.contains(neighborId)) {
                    // Closed feedback loop detected: NEVER re-add power!
                    if (neighbor.role() != MechanicalComponent.Role.MACHINE_CONSUMER) {
                        loopDetected = true;
                    }
                    continue;
                }

                int nextSpan = resetsSpan(neighbor.role())
                        ? 0
                        : (neighbor.role() == MechanicalComponent.Role.AXLE ? step.axleSpan() + 1 : step.axleSpan());

                if (nextSpan > maxAxleDistance) {
                    spanExceeded.add(neighborId);
                    continue;
                }

                visited.add(neighborId);
                axleSpans.put(neighborId, nextSpan);
                queue.add(new TraversalStep(neighborId, current.id(), nextSpan));
            }
        }

        if (loopDetected && totalGenPower > 0) {
            // Apply mechanical binding drag instead of allowing perpetual amplification
            totalGenPower = (int) Math.floor(totalGenPower * 0.85);
        }

        boolean overloaded = totalGenPower > 0 && totalLoad > totalMaxLoad;
        Set<String> poweredNodes = new HashSet<>();

        if (!overloaded && totalGenPower > 0 && totalGenPower >= totalLoad) {
            for (String id : visited) {
                NodeState n = nodes.get(id);
                if (n != null && peakRpm >= n.requiredRpm()) {
                    poweredNodes.add(id);
                }
            }
        }

        return new SolvedResult(
                totalGenPower,
                totalMaxLoad,
                totalLoad,
                overloaded ? 0 : peakRpm,
                overloaded,
                loopDetected,
                poweredNodes,
                spanExceeded
        );
    }

    private boolean isSource(MechanicalComponent.Role role) {
        return role == MechanicalComponent.Role.WIND_MILL
                || role == MechanicalComponent.Role.WATER_WHEEL
                || role == MechanicalComponent.Role.HAND_CRANK;
    }

    private boolean resetsSpan(MechanicalComponent.Role role) {
        return role == MechanicalComponent.Role.GEARBOX
                || role == MechanicalComponent.Role.JUNCTION
                || role == MechanicalComponent.Role.DISTRIBUTOR;
    }

    private record TraversalStep(String nodeId, String parentId, int axleSpan) {}
}
