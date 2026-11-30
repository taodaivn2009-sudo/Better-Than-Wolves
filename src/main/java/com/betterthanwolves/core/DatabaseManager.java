package com.betterthanwolves.core;

import com.betterthanwolves.BetterThanWolves;
import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;

import java.io.BufferedReader;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;

public final class DatabaseManager {

    private static final int SCHEMA_VERSION = 1;

    private final BetterThanWolves plugin;
    private final ConfigManager config;
    private final ExecutorService dbExecutor = Executors.newFixedThreadPool(2, r -> {
        Thread t = new Thread(r, "BTW-Database-Worker");
        t.setDaemon(true);
        return t;
    });

    private HikariDataSource dataSource;
    private File sqliteFile;

    public DatabaseManager(BetterThanWolves plugin, ConfigManager config) {
        this.plugin = plugin;
        this.config = config;
    }

    public void initialize() {
        HikariConfig hikari = new HikariConfig();
        hikari.setPoolName("BetterThanWolves-Pool");

        if ("mysql".equalsIgnoreCase(config.getDatabaseType()) || "mariadb".equalsIgnoreCase(config.getDatabaseType())) {
            String jdbc = "jdbc:mariadb://" + config.getMysqlHost() + ":" + config.getMysqlPort()
                    + "/" + config.getMysqlDatabase() + "?useUnicode=true&characterEncoding=utf8";
            hikari.setJdbcUrl(jdbc);
            hikari.setUsername(config.getMysqlUser());
            hikari.setPassword(config.getMysqlPassword());
            hikari.setMaximumPoolSize(8);
        } else {
            if (!plugin.getDataFolder().exists()) {
                plugin.getDataFolder().mkdirs();
            }
            this.sqliteFile = new File(plugin.getDataFolder(), "betterthanwolves.db");
            hikari.setJdbcUrl("jdbc:sqlite:" + sqliteFile.getAbsolutePath());
            hikari.setMaximumPoolSize(2);
            hikari.addDataSourceProperty("journal_mode", "WAL");
            hikari.addDataSourceProperty("synchronous", "NORMAL");
        }

        hikari.setConnectionTimeout(10_000L);
        this.dataSource = new HikariDataSource(hikari);
        runSchemaMigration();
    }

    private void runSchemaMigration() {
        try (InputStream in = plugin.getResource("schema.sql")) {
            if (in == null) {
                throw new IllegalStateException("Missing bundled schema.sql resource");
            }
            String sql = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))
                    .lines().collect(Collectors.joining("\n"));

            try (Connection conn = getConnection(); Statement stmt = conn.createStatement()) {
                for (String statement : sql.split(";")) {
                    String trimmed = statement.trim();
                    if (!trimmed.isEmpty() && !trimmed.startsWith("--")) {
                        stmt.execute(trimmed);
                    }
                }
                try (PreparedStatement meta = conn.prepareStatement(
                        "REPLACE INTO btw_schema_meta (meta_key, meta_value, updated_at) VALUES (?, ?, ?)")) {
                    meta.setString(1, "schema_version");
                    meta.setString(2, String.valueOf(SCHEMA_VERSION));
                    meta.setLong(3, System.currentTimeMillis());
                    meta.executeUpdate();
                }
            }
        } catch (Exception ex) {
            plugin.getLogger().severe("Database migration failed: " + ex.getMessage());
            throw new RuntimeException(ex);
        }
    }

    public Connection getConnection() throws SQLException {
        if (dataSource == null) {
            throw new SQLException("Database pool is not initialized");
        }
        return dataSource.getConnection();
    }

    public CompletableFuture<Void> runAsync(SQLRunnable task) {
        return CompletableFuture.runAsync(() -> {
            try (Connection conn = getConnection()) {
                task.run(conn);
            } catch (SQLException ex) {
                plugin.getLogger().severe("Async DB operation failed: " + ex.getMessage());
            }
        }, dbExecutor);
    }

    public String createBackup() {
        if (sqliteFile == null || !sqliteFile.exists()) {
            return "MySQL/MariaDB managed backup recommended via mysqldump";
        }
        File backupDir = new File(plugin.getDataFolder(), "backups");
        if (!backupDir.exists()) {
            backupDir.mkdirs();
        }
        String stamp = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss").format(LocalDateTime.now());
        File target = new File(backupDir, "btw-backup-" + stamp + ".db");
        try {
            Files.copy(sqliteFile.toPath(), target.toPath(), StandardCopyOption.REPLACE_EXISTING);
            return target.getName();
        } catch (IOException ex) {
            plugin.getLogger().warning("Backup failed: " + ex.getMessage());
            return "FAILED: " + ex.getMessage();
        }
    }

    public void shutdown() {
        dbExecutor.shutdown();
        if (dataSource != null && !dataSource.isClosed()) {
            dataSource.close();
        }
    }

    @FunctionalInterface
    public interface SQLRunnable {
        void run(Connection connection) throws SQLException;
    }
}
