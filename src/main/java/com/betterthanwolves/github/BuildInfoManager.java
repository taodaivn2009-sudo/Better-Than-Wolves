package com.betterthanwolves.github;

import com.betterthanwolves.BetterThanWolves;

import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;

public final class BuildInfoManager {

    private final String pluginVersion;
    private final String paperApiVersion;
    private final String javaVersion;
    private final String buildTimestamp;
    private final String gitCommit;

    public BuildInfoManager(BetterThanWolves plugin) {
        Properties props = new Properties();
        try (InputStream in = plugin.getResource("build-info.properties")) {
            if (in != null) {
                props.load(in);
            }
        } catch (IOException ignored) {
            // Fall back to manifest defaults
        }
        this.pluginVersion = props.getProperty("plugin.version", plugin.getPluginMeta().getVersion());
        this.paperApiVersion = props.getProperty("paper.api", "Paper 26.3 (1.21.4)");
        this.javaVersion = props.getProperty("java.version", System.getProperty("java.version", "21"));
        this.buildTimestamp = props.getProperty("build.timestamp", "local-dev");
        this.gitCommit = props.getProperty("git.commit", "workspace");
    }

    public String getPluginVersion() { return pluginVersion; }
    public String getPaperApiVersion() { return paperApiVersion; }
    public String getJavaVersion() { return javaVersion; }
    public String getBuildTimestamp() { return buildTimestamp; }
    public String getGitCommit() { return gitCommit; }

    public String formatSummary() {
        return "BetterThanWolves v" + pluginVersion
                + " | Paper: " + paperApiVersion
                + " | Java: " + javaVersion
                + " | Commit: " + gitCommit
                + " | Built: " + buildTimestamp;
    }
}
