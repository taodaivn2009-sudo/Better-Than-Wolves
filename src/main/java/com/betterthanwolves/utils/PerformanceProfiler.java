package com.betterthanwolves.utils;

import com.betterthanwolves.BetterThanWolves;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

public final class PerformanceProfiler {

    private final BetterThanWolves plugin;
    private final Map<String, Long> activeStart = new ConcurrentHashMap<>();
    private final Map<String, Double> avgMicros = new ConcurrentHashMap<>();

    public PerformanceProfiler(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public void startSample(String bucket) {
        activeStart.put(bucket, System.nanoTime());
    }

    public void endSample(String bucket) {
        Long start = activeStart.remove(bucket);
        if (start == null) return;
        double micros = (System.nanoTime() - start) / 1_000.0;
        avgMicros.merge(bucket, micros, (oldVal, newVal) -> (oldVal * 0.85) + (newVal * 0.15));
    }

    public String formatSummary() {
        if (avgMicros.isEmpty()) return "Profiler: No tick samples yet.";
        return "Profiler avg (us/tick): " + avgMicros.entrySet().stream()
                .map(e -> e.getKey() + "=" + String.format("%.1fus", e.getValue()))
                .collect(Collectors.joining(" | "));
    }
}
