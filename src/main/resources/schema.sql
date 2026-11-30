-- BetterThanWolves Paper 26.3 Portable Database Schema (SQLite & MySQL/MariaDB)

CREATE TABLE IF NOT EXISTS btw_schema_meta (
    meta_key VARCHAR(64) PRIMARY KEY,
    meta_value VARCHAR(255) NOT NULL,
    updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS btw_players (
    player_uuid VARCHAR(36) PRIMARY KEY,
    player_name VARCHAR(32) NOT NULL,
    current_age INT NOT NULL DEFAULT 1,
    tech_xp BIGINT NOT NULL DEFAULT 0,
    unlocked_techs TEXT NOT NULL,
    production_stats TEXT NOT NULL,
    locale VARCHAR(8) NOT NULL DEFAULT 'vi',
    bedrock_client BOOLEAN NOT NULL DEFAULT FALSE,
    last_seen BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS btw_quests (
    player_uuid VARCHAR(36) NOT NULL,
    quest_id VARCHAR(64) NOT NULL,
    progress INT NOT NULL DEFAULT 0,
    target INT NOT NULL DEFAULT 1,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at BIGINT DEFAULT 0,
    PRIMARY KEY (player_uuid, quest_id)
);

CREATE TABLE IF NOT EXISTS btw_machines (
    machine_id VARCHAR(64) PRIMARY KEY,
    machine_type VARCHAR(32) NOT NULL,
    world_name VARCHAR(64) NOT NULL,
    x INT NOT NULL,
    y INT NOT NULL,
    z INT NOT NULL,
    chunk_x INT NOT NULL,
    chunk_z INT NOT NULL,
    facing VARCHAR(16) NOT NULL,
    owner_uuid VARCHAR(36),
    state_json TEXT NOT NULL,
    updated_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_btw_machines_chunk ON btw_machines (world_name, chunk_x, chunk_z);

CREATE TABLE IF NOT EXISTS btw_farms (
    farm_key VARCHAR(96) PRIMARY KEY,
    world_name VARCHAR(64) NOT NULL,
    x INT NOT NULL,
    y INT NOT NULL,
    z INT NOT NULL,
    crop_type VARCHAR(32) NOT NULL,
    stage INT NOT NULL DEFAULT 0,
    moisture INT NOT NULL DEFAULT 0,
    soil_quality INT NOT NULL DEFAULT 50,
    has_weeds BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS btw_lobby_return (
    player_uuid VARCHAR(36) PRIMARY KEY,
    world_uuid VARCHAR(36) NOT NULL,
    world_name VARCHAR(64) NOT NULL,
    x DOUBLE NOT NULL,
    y DOUBLE NOT NULL,
    z DOUBLE NOT NULL,
    yaw FLOAT NOT NULL,
    pitch FLOAT NOT NULL,
    gamemode VARCHAR(24) NOT NULL,
    health DOUBLE NOT NULL,
    food_level INT NOT NULL,
    exp_level INT NOT NULL,
    exp_progress FLOAT NOT NULL,
    first_join BOOLEAN NOT NULL DEFAULT FALSE,
    saved_at BIGINT NOT NULL
);
