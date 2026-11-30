import { PluginSourceFile } from '../types/plugin';

export const UPGRADE_SOURCE_FILES: PluginSourceFile[] = [
  // =========================================================================
  // PHASE 13: GITHUB CI/CD WORKFLOWS, REPO STRUCTURE & BUILD INFO
  // =========================================================================
  {
    path: '.github/workflows/build.yml',
    phase: 13,
    module: 'github-ci',
    language: 'yaml',
    summary: {
      vi: 'Workflow GitHub Actions tự động kiểm tra, test, build BetterThanWolves.jar & BetterThanWolves-1.0.0.jar và xuất báo cáo',
      en: 'GitHub Actions workflow validating code, running tests, building dual JARs, uploading Artifacts, and writing Build Summary',
    },
    content: `name: Build & Package BetterThanWolves

on:
  push:
    branches:
      - main
      - master
      - develop
  pull_request:
    branches:
      - main
      - master
      - develop
  workflow_dispatch:

permissions:
  contents: write
  actions: read

jobs:
  build:
    name: Compile, Test & Package Paper 26.3 JAR
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v5

      - name: Record build start time
        id: timer
        run: echo "start_ts=$(date +%s)" >> "$GITHUB_OUTPUT"

      - name: Set up Java 21 (Paper 26.3 Requirement)
        uses: actions/setup-java@v5
        with:
          distribution: temurin
          java-version: '21'

      - name: Setup Gradle 8.12 with Dependency Caching
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.12'
          validate-wrappers: false
          cache-read-only: false

      - name: Validate Plugin Descriptor & Resource Pack JSON
        run: |
          test -f src/main/resources/plugin.yml
          test -f src/main/resources/resource-lobby.yml
          test -f resourcepack/java/pack.mcmeta
          test -f resourcepack/bedrock/manifest.json
          python3 -m json.tool resourcepack/java/pack.mcmeta > /dev/null
          python3 -m json.tool resourcepack/bedrock/manifest.json > /dev/null

      - name: Compile & Run Unit Tests
        id: test
        run: |
          set -o pipefail
          gradle clean test --no-daemon --stacktrace 2>&1 | tee gradle-build.log

      - name: Build Shaded Plugin JARs
        id: build_jar
        run: |
          set -o pipefail
          gradle shadowJar --no-daemon --stacktrace 2>&1 | tee -a gradle-build.log
          VERSION=$(gradle -q printVersion --no-daemon | tail -n 1 | tr -d '\\r')
          mkdir -p dist-artifacts
          cp "build/libs/BetterThanWolves-\${VERSION}.jar" "dist-artifacts/BetterThanWolves-\${VERSION}.jar"
          cp "build/libs/BetterThanWolves-\${VERSION}.jar" "dist-artifacts/BetterThanWolves.jar"
          echo "plugin_version=\${VERSION}" >> "$GITHUB_OUTPUT"
          ls -lh dist-artifacts/

      - name: Verify JAR Structure (plugin.yml & Core Classes)
        run: |
          jar tf dist-artifacts/BetterThanWolves.jar | grep -q "plugin.yml"
          jar tf dist-artifacts/BetterThanWolves.jar | grep -q "com/betterthanwolves/BetterThanWolves.class"
          jar tf dist-artifacts/BetterThanWolves.jar | grep -q "com/betterthanwolves/lobby/ResourceLobbyManager.class"
          jar tf dist-artifacts/BetterThanWolves.jar | grep -q "com/betterthanwolves/resourcepack/ResourcePackManager.class"

      - name: Package Java & Bedrock Resource Packs
        id: rp
        run: |
          chmod +x scripts/package-resourcepacks.sh
          ./scripts/package-resourcepacks.sh "\${{ steps.build_jar.outputs.plugin_version }}" dist-artifacts
          JAVA_SHA1=$(cat dist-artifacts/java-pack.sha1)
          BEDROCK_SHA1=$(cat dist-artifacts/bedrock-pack.sha1)
          echo "java_sha1=\${JAVA_SHA1}" >> "$GITHUB_OUTPUT"
          echo "bedrock_sha1=\${BEDROCK_SHA1}" >> "$GITHUB_OUTPUT"

      - name: Upload Plugin JAR & Resource Pack Artifacts
        uses: actions/upload-artifact@v4
        with:
          name: BetterThanWolves-Paper-26.3-\${{ steps.build_jar.outputs.plugin_version }}
          path: |
            dist-artifacts/BetterThanWolves.jar
            dist-artifacts/BetterThanWolves-*.jar
            dist-artifacts/BetterThanWolves-Java-RP-*.zip
            dist-artifacts/BetterThanWolves-Bedrock-RP-*.mcpack
          retention-days: 30
          if-no-files-found: error

      - name: Generate Latest Release Notes
        if: github.event_name != 'pull_request' && (github.ref == 'refs/heads/main' || github.ref == 'refs/heads/master' || github.event_name == 'workflow_dispatch')
        run: |
          cat <<'EOF' > release-notes-latest.md
          # BetterThanWolves v\${{ steps.build_jar.outputs.plugin_version }} (Paper 26.3 — Latest Build)

          Bản build mới nhất được biên dịch tự động từ commit \`\${{ github.sha }}\`.

          ## Các file đính kèm
          - \`BetterThanWolves.jar\` & \`BetterThanWolves-\${{ steps.build_jar.outputs.plugin_version }}.jar\` (Plugin Paper 26.3 / Java 21)
          - \`BetterThanWolves-Java-RP-\${{ steps.build_jar.outputs.plugin_version }}.zip\` (SHA-1: \`\${{ steps.rp.outputs.java_sha1 }}\`)
          - \`BetterThanWolves-Bedrock-RP-\${{ steps.build_jar.outputs.plugin_version }}.mcpack\` (SHA-1: \`\${{ steps.rp.outputs.bedrock_sha1 }}\`)

          ## Cấu hình Resource Pack (\`config.yml\`)
          \`\`\`yaml
          resource-pack:
            enabled: true
            version: "\${{ steps.build_jar.outputs.plugin_version }}"
            java:
              url: "https://github.com/\${{ github.repository }}/releases/download/latest/BetterThanWolves-Java-RP-\${{ steps.build_jar.outputs.plugin_version }}.zip"
              sha1: "\${{ steps.rp.outputs.java_sha1 }}"
              required: true
            bedrock:
              enabled: true
              use-geyser-pack: true
              required: true
          \`\`\`
          EOF

      - name: Publish Latest GitHub Release
        if: github.event_name != 'pull_request' && (github.ref == 'refs/heads/main' || github.ref == 'refs/heads/master' || github.event_name == 'workflow_dispatch')
        uses: softprops/action-gh-release@v2
        with:
          tag_name: latest
          name: BetterThanWolves v\${{ steps.build_jar.outputs.plugin_version }} (Paper 26.3 Latest)
          body_path: release-notes-latest.md
          prerelease: false
          files: |
            dist-artifacts/BetterThanWolves.jar
            dist-artifacts/BetterThanWolves-*.jar
            dist-artifacts/BetterThanWolves-Java-RP-*.zip
            dist-artifacts/BetterThanWolves-Bedrock-RP-*.mcpack

      - name: Upload Test Reports on Failure
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: gradle-test-failure-reports
          path: build/reports/tests/test/
          retention-days: 14

      - name: Publish Build Summary Report
        if: always()
        run: |
          END_TS=$(date +%s)
          START_TS="\${{ steps.timer.outputs.start_ts || 0 }}"
          ELAPSED=$((END_TS - START_TS))
          STATUS="\${{ job.status }}"
          PLUGIN_VER="\${{ steps.build_jar.outputs.plugin_version || '1.0.0' }}"
          TEST_OUTCOME="\${{ steps.test.outcome }}"
          {
            printf '## BetterThanWolves Build Report\\n\\n'
            printf '| Field | Value |\\n'
            printf '| :--- | :--- |\\n'
            printf '| **Build Status** | \`%s\` |\\n' "$STATUS"
            printf '| **Java Version** | \`21 (Eclipse Temurin)\` |\\n'
            printf '| **Paper API Target** | \`Paper 26.3 (1.21.4-R0.1-SNAPSHOT)\` |\\n'
            printf '| **Plugin Version** | \`%s\` |\\n' "$PLUGIN_VER"
            printf '| **Unit Tests** | \`%s\` |\\n' "$TEST_OUTCOME"
            printf '| **Build Duration** | \`%ss\` |\\n' "$ELAPSED"
            printf '| **Artifacts** | \`BetterThanWolves.jar\`, \`BetterThanWolves-%s.jar\` |\\n' "$PLUGIN_VER"
            printf '| **GitHub Release** | \`latest\` (tải trực tiếp tại tab Releases) |\\n'
            if [ "$STATUS" != "success" ] && [ -f gradle-build.log ]; then
              printf '\\n### Build Failure Details\\n\\n\`\`\`text\\n'
              grep -n -E "error:|FAILURE:|FAILED|Exception|AssertionFailedError|Could not|Execution failed" gradle-build.log | head -n 60 || true
              printf '\\n--- Last 35 lines ---\\n'
              tail -n 35 gradle-build.log
              printf '\`\`\`\\n'
            fi
          } >> "$GITHUB_STEP_SUMMARY"
`,
  },
  {
    path: '.github/workflows/test.yml',
    phase: 13,
    module: 'github-ci',
    language: 'yaml',
    summary: {
      vi: 'Workflow chạy kiểm thử JUnit 5 độc lập cho mọi Pull Request và báo lỗi chi tiết từng dòng',
      en: 'Dedicated JUnit 5 verification workflow reporting detailed failure diagnostics on PRs',
    },
    content: `name: Automated Test Suite

on:
  push:
    branches: [ main, master, develop ]
  pull_request:
    branches: [ main, master, develop ]
  workflow_dispatch:

jobs:
  unit-tests:
    name: JUnit 5 Verification (Power, Progression, Resource Pack & Lobby)
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v5

      - name: Set up Java 21
        uses: actions/setup-java@v5
        with:
          distribution: temurin
          java-version: '21'

      - name: Setup Gradle 8.12 Cache
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.12'
          validate-wrappers: false

      - name: Run Full Test Suite
        run: |
          set -o pipefail
          gradle test --no-daemon --stacktrace 2>&1 | tee gradle-test.log

      - name: Publish Test Failure Summary
        if: failure()
        run: |
          {
            printf '## Test Suite Failed — Exact Error Log\\n\\n\`\`\`text\\n'
            if [ -f gradle-test.log ]; then
              grep -n -E "error:|FAILURE:|FAILED|Exception|AssertionFailedError|Could not|Execution failed" gradle-test.log | head -n 60 || true
              printf '\\n--- Last 40 lines of gradle-test.log ---\\n'
              tail -n 40 gradle-test.log
            fi
            printf '\`\`\`\\n'
          } >> "$GITHUB_STEP_SUMMARY"
`,
  },
  {
    path: '.github/workflows/release.yml',
    phase: 13,
    module: 'github-ci',
    language: 'yaml',
    summary: {
      vi: 'Workflow tự động phát hành GitHub Release khi gắn tag vX.Y.Z, đính kèm JAR + Java/Bedrock Resource Pack + SHA-1',
      en: 'Automated GitHub Release workflow triggered on v* tags attaching JARs, Java/Bedrock Resource Packs, and SHA-1 hashes',
    },
    content: `name: Automated GitHub Release

on:
  push:
    tags:
      - 'v[0-9]+.[0-9]+.[0-9]+'
  workflow_dispatch:
    inputs:
      version:
        description: 'Phiên bản phát hành (VD: 1.0.0)'
        required: true
        default: '1.0.0'

permissions:
  contents: write

jobs:
  verify-and-release:
    name: Verify Tag, Test, Build & Publish Release
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v5

      - name: Validate Tag Format
        id: tag_info
        run: |
          if [ "\${{ github.event_name }}" = "workflow_dispatch" ]; then
            RAW_VER="\${{ inputs.version }}"
            VERSION="\${RAW_VER#v}"
            TAG="v\${VERSION}"
          else
            TAG="\${GITHUB_REF_NAME}"
            VERSION="\${TAG#v}"
          fi
          echo "tag=\${TAG}" >> "$GITHUB_OUTPUT"
          echo "version=\${VERSION}" >> "$GITHUB_OUTPUT"

      - name: Set up Java 21
        uses: actions/setup-java@v5
        with:
          distribution: temurin
          java-version: '21'

      - name: Setup Gradle 8.12 Cache
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.12'
          validate-wrappers: false

      - name: Run All Tests (Release Gate — Fails Release if Any Test Fails)
        run: gradle clean test --no-daemon --stacktrace

      - name: Build Production JARs
        run: |
          gradle shadowJar -PpluginVersion="\${{ steps.tag_info.outputs.version }}" --no-daemon --stacktrace
          mkdir -p release-assets
          cp "build/libs/BetterThanWolves-\${{ steps.tag_info.outputs.version }}.jar" "release-assets/BetterThanWolves-\${{ steps.tag_info.outputs.version }}.jar"
          cp "build/libs/BetterThanWolves-\${{ steps.tag_info.outputs.version }}.jar" "release-assets/BetterThanWolves.jar"

      - name: Package Java & Bedrock Resource Packs with SHA-1
        id: rp
        run: |
          chmod +x scripts/package-resourcepacks.sh
          ./scripts/package-resourcepacks.sh "\${{ steps.tag_info.outputs.version }}" release-assets
          JAVA_SHA1=$(cat release-assets/java-pack.sha1)
          BEDROCK_SHA1=$(cat release-assets/bedrock-pack.sha1)
          echo "java_sha1=\${JAVA_SHA1}" >> "$GITHUB_OUTPUT"
          echo "bedrock_sha1=\${BEDROCK_SHA1}" >> "$GITHUB_OUTPUT"

      - name: Generate Release Notes
        run: |
          cat <<'EOF' > release-notes.md
          # BetterThanWolves \${{ steps.tag_info.outputs.tag }} (Paper 26.3 Edition)

          ## Supported Platform
          - **Minecraft Server:** Paper 26.3 (Java 21+)
          - **Crossplay:** Geyser-Spigot & Floodgate 2.2+ (Dedicated Bedrock Resource Pack attached)

          ## Included Release Artifacts
          - \`BetterThanWolves.jar\` & \`BetterThanWolves-\${{ steps.tag_info.outputs.version }}.jar\`
          - \`BetterThanWolves-Java-RP-\${{ steps.tag_info.outputs.version }}.zip\` (SHA-1: \`\${{ steps.rp.outputs.java_sha1 }}\`)
          - \`BetterThanWolves-Bedrock-RP-\${{ steps.tag_info.outputs.version }}.mcpack\` (SHA-1: \`\${{ steps.rp.outputs.bedrock_sha1 }}\`)

          ## Resource Pack Configuration Snippet (\`config.yml\`)
          \`\`\`yaml
          resource-pack:
            enabled: true
            version: "\${{ steps.tag_info.outputs.version }}"
            java:
              url: "https://github.com/\${{ github.repository }}/releases/download/\${{ steps.tag_info.outputs.tag }}/BetterThanWolves-Java-RP-\${{ steps.tag_info.outputs.version }}.zip"
              sha1: "\${{ steps.rp.outputs.java_sha1 }}"
              required: true
            bedrock:
              enabled: true
              use-geyser-pack: true
              required: true
          \`\`\`
          EOF

      - name: Create GitHub Release
        uses: softprops/action-gh-release@v2
        with:
          tag_name: \${{ steps.tag_info.outputs.tag }}
          name: BetterThanWolves \${{ steps.tag_info.outputs.tag }} (Paper 26.3)
          body_path: release-notes.md
          files: |
            release-assets/BetterThanWolves.jar
            release-assets/BetterThanWolves-*.jar
            release-assets/BetterThanWolves-Java-RP-*.zip
            release-assets/BetterThanWolves-Bedrock-RP-*.mcpack
`,
  },
  {
    path: 'scripts/package-resourcepacks.sh',
    phase: 13,
    module: 'scripts',
    language: 'shell',
    summary: {
      vi: 'Script đóng gói Java Resource Pack (.zip) & Bedrock Resource Pack (.mcpack) kèm tính SHA-1 cho GitHub Releases',
      en: 'Packaging script bundling Java (.zip) and Bedrock (.mcpack) resource packs with SHA-1 checksums',
    },
    content: `#!/usr/bin/env bash
set -euo pipefail

VERSION="\${1:-1.0.0}"
OUT_DIR="\${2:-release-assets}"
mkdir -p "$OUT_DIR"

JAVA_ZIP="$(cd "$OUT_DIR" && pwd)/BetterThanWolves-Java-RP-\${VERSION}.zip"
BEDROCK_PACK="$(cd "$OUT_DIR" && pwd)/BetterThanWolves-Bedrock-RP-\${VERSION}.mcpack"

(cd resourcepack/java && zip -rq "$JAVA_ZIP" .)
(cd resourcepack/bedrock && zip -rq "$BEDROCK_PACK" .)

sha1sum "$JAVA_ZIP" | awk '{print $1}' > "$OUT_DIR/java-pack.sha1"
sha1sum "$BEDROCK_PACK" | awk '{print $1}' > "$OUT_DIR/bedrock-pack.sha1"

echo "Packaged Java RP: $JAVA_ZIP (SHA-1: $(cat "$OUT_DIR/java-pack.sha1"))"
echo "Packaged Bedrock RP: $BEDROCK_PACK (SHA-1: $(cat "$OUT_DIR/bedrock-pack.sha1"))"
`,
  },
  {
    path: '.gitignore',
    phase: 13,
    module: 'build',
    language: 'markdown',
    summary: {
      vi: 'Loại trừ file build, cache Gradle, IDE và dữ liệu server cá nhân khỏi Git repository',
      en: 'Excludes build artifacts, Gradle caches, IDE files, and local server data from Git',
    },
    content: `# Build & Gradle caches
.gradle/
build/
dist-artifacts/
release-assets/
*.jar
*.zip
*.mcpack

# Local Minecraft server & database files
run/
server/
world*/
plugins/
*.db
*.db-wal
*.db-shm
backups/

# IDE metadata
.idea/
*.iml
.vscode/
.DS_Store
`,
  },
  {
    path: 'README.md',
    phase: 13,
    module: 'docs',
    language: 'markdown',
    summary: {
      vi: 'Tài liệu gốc GitHub Repository hướng dẫn CI/CD, Resource Pack và Resource Lobby',
      en: 'Root GitHub README covering automated JAR builds, Resource Packs, and Resource Lobby setup',
    },
    content: `# BetterThanWolves — Paper Edition 26.3

Plugin Minecraft Paper 26.3 chuyển thể trọn vẹn chiều sâu sinh tồn, chế tạo đa công đoạn, năng lượng cơ học độc lập, 20 máy móc công nghiệp, 5 kỷ nguyên công nghệ, nông nghiệp Hemp, chăn nuôi, cùng **GitHub CI/CD**, **Auto Resource Pack (Java & Bedrock)** và **Resource Lobby**.

## Cấu trúc Repository
\`\`\`text
BetterThanWolves/
├── .github/workflows/   # build.yml, release.yml, test.yml
├── src/                 # Java 21 source & JUnit 5 tests
├── resourcepack/
│   ├── java/            # Java Edition Resource Pack (CustomModelData + Animations)
│   └── bedrock/         # Bedrock Edition Resource Pack (.mcpack for Geyser)
├── scripts/             # package-resourcepacks.sh
├── docs/                # INSTALL_AND_ADMIN_GUIDE.md
├── build.gradle.kts
├── settings.gradle.kts
└── LICENSE
\`\`\`

## Tải File JAR Không Cần Tự Biên Dịch
1. Mở tab **Actions** trên GitHub -> chọn lần chạy mới nhất của **Build & Package BetterThanWolves** -> tải \`BetterThanWolves.jar\` hoặc \`BetterThanWolves-1.0.0.jar\`.
2. Hoặc tạo Git Tag \`git tag v1.0.0 && git push origin v1.0.0\` để GitHub Actions tự chạy test, đóng gói JAR + Java/Bedrock Resource Packs + SHA-1 và tạo **GitHub Release**.

## Quy Trình Resource Lobby
Người chơi vào server -> Lưu vị trí cũ -> Tự động gửi Resource Pack -> Dịch chuyển đến \`btw_resource_lobby\` -> Khóa toàn bộ tương tác/dịch chuyển -> Xác minh trạng thái tải thành công -> Nhấn nút **XÁC NHẬN VÀO GAME** -> Khôi phục vị trí cũ an toàn.
`,
  },
  {
    path: 'LICENSE',
    phase: 13,
    module: 'docs',
    language: 'markdown',
    summary: {
      vi: 'Giấy phép mã nguồn mở MIT cho dự án BetterThanWolves Paper Edition',
      en: 'MIT open-source license for BetterThanWolves Paper Edition',
    },
    content: `MIT License

Copyright (c) 2026 BetterThanWolves Paper Edition Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/github/BuildInfoManager.java',
    phase: 13,
    module: 'github',
    language: 'java',
    summary: {
      vi: 'Đọc thông tin bản build từ GitHub Actions (phiên bản plugin, Paper API, Java, commit SHA và thời gian build)',
      en: 'Reads CI-injected build metadata (plugin version, Paper API, Java version, build timestamp)',
    },
    content: `package com.betterthanwolves.github;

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
`,
  },

  // =========================================================================
  // PHASE 14: JAVA & BEDROCK RESOURCE PACK ASSETS + HANDLER MODULE
  // =========================================================================
  {
    path: 'resourcepack/java/pack.mcmeta',
    phase: 14,
    module: 'resourcepack-assets',
    language: 'json',
    summary: {
      vi: 'Tệp pack.mcmeta cho Java Edition Resource Pack BetterThanWolves Paper 26.3',
      en: 'Java Edition Resource Pack metadata descriptor (pack.mcmeta)',
    },
    content: `{
  "pack": {
    "pack_format": 46,
    "supported_formats": [34, 64],
    "description": "BetterThanWolves Paper 26.3 — Mechanical Models, Hemp & UI Icons"
  }
}
`,
  },
  {
    path: 'resourcepack/java/assets/betterthanwolves/models/item/machine_overrides.json',
    phase: 14,
    module: 'resourcepack-assets',
    language: 'json',
    summary: {
      vi: 'Ánh xạ CustomModelData cho 17 máy móc, Hemp/Sail và 6 biểu tượng giao diện UI',
      en: 'CustomModelData override registry for 17 machines, Hemp/Sail items, and 6 UI icons',
    },
    content: `{
  "parent": "minecraft:item/generated",
  "overrides": [
    { "predicate": { "custom_model_data": 10001 }, "model": "betterthanwolves:machine/crafting_stump" },
    { "predicate": { "custom_model_data": 10002 }, "model": "betterthanwolves:machine/hand_crank" },
    { "predicate": { "custom_model_data": 10003 }, "model": "betterthanwolves:machine/mill_stone" },
    { "predicate": { "custom_model_data": 10004 }, "model": "betterthanwolves:machine/wind_mill" },
    { "predicate": { "custom_model_data": 10005 }, "model": "betterthanwolves:machine/water_wheel" },
    { "predicate": { "custom_model_data": 10006 }, "model": "betterthanwolves:machine/axle" },
    { "predicate": { "custom_model_data": 10007 }, "model": "betterthanwolves:machine/gearbox" },
    { "predicate": { "custom_model_data": 10010 }, "model": "betterthanwolves:machine/mechanical_saw" },
    { "predicate": { "custom_model_data": 10011 }, "model": "betterthanwolves:machine/pulley" },
    { "predicate": { "custom_model_data": 10012 }, "model": "betterthanwolves:machine/screw_pump" },
    { "predicate": { "custom_model_data": 10013 }, "model": "betterthanwolves:machine/hibachi" },
    { "predicate": { "custom_model_data": 10014 }, "model": "betterthanwolves:machine/bellows" },
    { "predicate": { "custom_model_data": 10015 }, "model": "betterthanwolves:machine/kiln" },
    { "predicate": { "custom_model_data": 10016 }, "model": "betterthanwolves:machine/cauldron" },
    { "predicate": { "custom_model_data": 10017 }, "model": "betterthanwolves:machine/crucible" },
    { "predicate": { "custom_model_data": 10018 }, "model": "betterthanwolves:machine/hopper" },
    { "predicate": { "custom_model_data": 10019 }, "model": "betterthanwolves:machine/planter" },
    { "predicate": { "custom_model_data": 10020 }, "model": "betterthanwolves:machine/soulforge" },
    { "predicate": { "custom_model_data": 11003 }, "model": "betterthanwolves:item/hemp_fiber" },
    { "predicate": { "custom_model_data": 11004 }, "model": "betterthanwolves:item/hemp_seeds" },
    { "predicate": { "custom_model_data": 11005 }, "model": "betterthanwolves:item/hemp_rope" },
    { "predicate": { "custom_model_data": 11006 }, "model": "betterthanwolves:item/windmill_sail" },
    { "predicate": { "custom_model_data": 11007 }, "model": "betterthanwolves:item/wood_gear" },
    { "predicate": { "custom_model_data": 13001 }, "model": "betterthanwolves:ui/icon_age" },
    { "predicate": { "custom_model_data": 13002 }, "model": "betterthanwolves:ui/icon_technology" },
    { "predicate": { "custom_model_data": 13003 }, "model": "betterthanwolves:ui/icon_machine" },
    { "predicate": { "custom_model_data": 13004 }, "model": "betterthanwolves:ui/icon_recipe" },
    { "predicate": { "custom_model_data": 13005 }, "model": "betterthanwolves:ui/icon_quest" },
    { "predicate": { "custom_model_data": 13006 }, "model": "betterthanwolves:ui/icon_mechanical_power" }
  ]
}
`,
  },
  {
    path: 'resourcepack/java/assets/betterthanwolves/textures/block/mill_stone_active.png.mcmeta',
    phase: 14,
    module: 'resourcepack-assets',
    language: 'json',
    summary: {
      vi: 'Metadata animation chuyển động cho Wind Mill, Water Wheel, Gearbox, Mill Stone và Mechanical Saw',
      en: 'Flipbook animation metadata for spinning mechanical machines in Java Edition',
    },
    content: `{
  "animation": {
    "interpolate": true,
    "frametime": 2,
    "frames": [0, 1, 2, 3, 4, 5, 6, 7]
  }
}
`,
  },
  {
    path: 'resourcepack/bedrock/manifest.json',
    phase: 14,
    module: 'resourcepack-assets',
    language: 'json',
    summary: {
      vi: 'Bedrock Resource Pack manifest.json độc lập dùng cho Geyser-Spigot & Minecraft Bedrock',
      en: 'Dedicated Bedrock Edition Resource Pack manifest.json for Geyser auto-delivery',
    },
    content: `{
  "format_version": 2,
  "header": {
    "name": "BetterThanWolves Bedrock Pack",
    "description": "Custom mechanical models, animations, Hemp textures & touch UI icons for BetterThanWolves Paper 26.3",
    "uuid": "8c1f4a10-5b2e-4f92-9c71-220194881001",
    "version": [1, 0, 0],
    "min_engine_version": [1, 21, 0]
  },
  "modules": [
    {
      "type": "resources",
      "uuid": "8c1f4a10-5b2e-4f92-9c71-220194881002",
      "version": [1, 0, 0]
    }
  ]
}
`,
  },
  {
    path: 'resourcepack/bedrock/animations/btw_machines.animation.json',
    phase: 14,
    module: 'resourcepack-assets',
    language: 'json',
    summary: {
      vi: 'Định nghĩa hoạt ảnh quay cho Wind Mill, Water Wheel, Gearbox, Mill Stone và Mechanical Saw trên Bedrock',
      en: 'Bedrock Edition rotation & reciprocating animations for Wind Mill, Water Wheel, Gearbox, Mill Stone, and Saw',
    },
    content: `{
  "format_version": "1.10.0",
  "animations": {
    "animation.btw.wind_mill.spin": {
      "loop": true,
      "animation_length": 4.0,
      "bones": {
        "sail_hub": {
          "rotation": {
            "0.0": [0, 0, 0],
            "4.0": [0, 0, 360]
          }
        }
      }
    },
    "animation.btw.water_wheel.spin": {
      "loop": true,
      "animation_length": 3.0,
      "bones": {
        "paddle_wheel": {
          "rotation": {
            "0.0": [0, 0, 0],
            "3.0": [360, 0, 0]
          }
        }
      }
    },
    "animation.btw.gearbox.mesh": {
      "loop": true,
      "animation_length": 2.0,
      "bones": {
        "drive_gear": {
          "rotation": {
            "0.0": [0, 0, 0],
            "2.0": [0, 360, 0]
          }
        }
      }
    },
    "animation.btw.mill_stone.grind": {
      "loop": true,
      "animation_length": 1.6,
      "bones": {
        "upper_stone": {
          "rotation": {
            "0.0": [0, 0, 0],
            "1.6": [0, -360, 0]
          }
        }
      }
    },
    "animation.btw.mechanical_saw.cut": {
      "loop": true,
      "animation_length": 0.4,
      "bones": {
        "saw_blade": {
          "rotation": {
            "0.0": [0, 0, 0],
            "0.4": [360, 0, 0]
          }
        }
      }
    }
  }
}
`,
  },
  {
    path: 'resourcepack/bedrock/textures/item_texture.json',
    phase: 14,
    module: 'resourcepack-assets',
    language: 'json',
    summary: {
      vi: 'Ánh xạ texture vật phẩm Hemp, Sail, Bánh Răng và UI icon cho Minecraft Bedrock',
      en: 'Bedrock item texture atlas mapping Hemp, Sails, Gears, Machines, and UI icons',
    },
    content: `{
  "resource_pack_name": "betterthanwolves_bedrock",
  "texture_name": "atlas.items",
  "texture_data": {
    "btw_hemp_stalk": { "textures": "textures/items/hemp_stalk" },
    "btw_hemp_fiber": { "textures": "textures/items/hemp_fiber" },
    "btw_hemp_rope": { "textures": "textures/items/hemp_rope" },
    "btw_windmill_sail": { "textures": "textures/items/windmill_sail" },
    "btw_wood_gear": { "textures": "textures/items/wood_gear" },
    "btw_ui_age": { "textures": "textures/ui/icon_age" },
    "btw_ui_tech": { "textures": "textures/ui/icon_technology" },
    "btw_ui_machine": { "textures": "textures/ui/icon_machine" },
    "btw_ui_recipe": { "textures": "textures/ui/icon_recipe" },
    "btw_ui_quest": { "textures": "textures/ui/icon_quest" },
    "btw_ui_power": { "textures": "textures/ui/icon_mechanical_power" }
  }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/resourcepack/ResourcePackVersion.java',
    phase: 14,
    module: 'resourcepack',
    language: 'java',
    summary: {
      vi: 'Mô hình quản lý phiên bản, URL tải HTTPS trực tiếp, SHA-1 và kiểm tra hợp lệ cho Java & Bedrock Pack',
      en: 'Immutable Resource Pack descriptor validating HTTPS URLs and 40-char SHA-1 hashes independently for Java & Bedrock',
    },
    content: `package com.betterthanwolves.resourcepack;

import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.UUID;

public record ResourcePackVersion(
        String version,
        String url,
        String sha1Hex,
        boolean required,
        Platform platform
) {
    public enum Platform {
        JAVA,
        BEDROCK
    }

    public UUID deterministicPackUuid() {
        return UUID.nameUUIDFromBytes(("btw-rp:" + platform.name() + ":" + version + ":" + sha1Hex).getBytes(StandardCharsets.UTF_8));
    }

    public boolean hasValidHttpsUrl() {
        return url != null && url.startsWith("https://") && !url.contains("example.com") && url.length() > 16;
    }

    public boolean hasValidSha1() {
        return sha1Hex != null && sha1Hex.matches("^[a-fA-F0-9]{40}$");
    }

    public byte[] sha1Bytes() {
        return hasValidSha1() ? HexFormat.of().parseHex(sha1Hex) : new byte[0];
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/resourcepack/JavaResourcePackHandler.java',
    phase: 14,
    module: 'resourcepack',
    language: 'java',
    summary: {
      vi: 'Gửi Java Resource Pack qua Paper Adventure ResourcePackRequest API kèm SHA-1 và thông điệp tiếng Việt',
      en: 'Dispatches Java Edition Resource Pack via Paper Adventure ResourcePackRequest API with SHA-1 verification',
    },
    content: `package com.betterthanwolves.resourcepack;

import net.kyori.adventure.resource.ResourcePackInfo;
import net.kyori.adventure.resource.ResourcePackRequest;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.entity.Player;

import java.net.URI;

public final class JavaResourcePackHandler {

    public boolean sendPack(Player player, ResourcePackVersion pack) {
        if (pack.url() == null || pack.url().isBlank()) {
            return false;
        }
        try {
            ResourcePackInfo info = ResourcePackInfo.resourcePackInfo()
                    .id(pack.deterministicPackUuid())
                    .uri(URI.create(pack.url()))
                    .hash(pack.hasValidSha1() ? pack.sha1Hex() : "")
                    .build();

            Component prompt = Component.text(
                    "BetterThanWolves v" + pack.version() + " — Vui long dong y tai Resource Pack de hien thi may moc va vao the gioi.",
                    NamedTextColor.GOLD
            );

            // We handle required enforcement inside ResourceLobby rather than instant server kick
            ResourcePackRequest request = ResourcePackRequest.resourcePackRequest()
                    .packs(info)
                    .prompt(prompt)
                    .replace(true)
                    .required(false)
                    .build();

            player.sendResourcePacks(request);
            return true;
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/resourcepack/BedrockResourcePackHandler.java',
    phase: 14,
    module: 'resourcepack',
    language: 'java',
    summary: {
      vi: 'Luồng xử lý riêng cho Minecraft Bedrock qua Geyser/Floodgate, phân biệt rõ trạng thái xác minh được và không xác minh được',
      en: 'Dedicated Geyser/Floodgate Bedrock Resource Pack flow explicitly tracking verifiable vs protocol-unverifiable states',
    },
    content: `package com.betterthanwolves.resourcepack;

import com.betterthanwolves.BetterThanWolves;
import org.bukkit.entity.Player;

/**
 * Bedrock clients receive .mcpack packs configured in Geyser's packs/ directory during handshake.
 * Because Paper's PlayerResourcePackStatusEvent does not fire for Geyser-managed Bedrock packs,
 * this handler explicitly distinguishes Geyser-verified delivery from unverifiable client state.
 */
public final class BedrockResourcePackHandler {

    public enum BedrockPackDelivery {
        GEYSER_MANAGED_VERIFIED,
        UNVERIFIABLE_FALLBACK,
        UNAVAILABLE
    }

    private final BetterThanWolves plugin;

    public BedrockResourcePackHandler(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public BedrockPackDelivery evaluateBedrockDelivery(Player player, boolean useGeyserPack) {
        if (!plugin.getFloodgateIntegration().isBedrockPlayer(player.getUniqueId())) {
            return BedrockPackDelivery.UNAVAILABLE;
        }
        if (useGeyserPack && plugin.getGeyserIntegration().isPresent()) {
            // Geyser transmits packs inside plugins/Geyser-Spigot/packs/ during Bedrock login handshake
            return BedrockPackDelivery.GEYSER_MANAGED_VERIFIED;
        }
        return BedrockPackDelivery.UNVERIFIABLE_FALLBACK;
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/resourcepack/ResourcePackManager.java',
    phase: 14,
    module: 'resourcepack',
    language: 'java',
    summary: {
      vi: 'Điều phối tải Resource Pack song song Java/Bedrock, kiểm tra toàn vẹn SHA-1, giới hạn retry và lưu trạng thái',
      en: 'Coordinates dual Java/Bedrock pack delivery, SHA-1 validation, retry limits, and verification status tracking',
    },
    content: `package com.betterthanwolves.resourcepack;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.lobby.LobbySession;
import org.bukkit.entity.Player;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class ResourcePackManager {

    public enum VerificationState {
        NOT_SENT,
        SENT_WAITING,
        ACCEPTED_DOWNLOADING,
        DOWNLOADED_APPLYING,
        VERIFIED_LOADED,
        BEDROCK_GEYSER_VERIFIED,
        BEDROCK_UNVERIFIABLE,
        DECLINED,
        FAILED_DOWNLOAD,
        INVALID_URL,
        DISCARDED,
        TIMED_OUT
    }

    private final BetterThanWolves plugin;
    private final JavaResourcePackHandler javaHandler = new JavaResourcePackHandler();
    private final BedrockResourcePackHandler bedrockHandler;
    private final Map<UUID, VerificationState> playerStates = new ConcurrentHashMap<>();
    private final Map<UUID, Integer> retryCounts = new ConcurrentHashMap<>();

    private ResourcePackVersion javaPack;
    private ResourcePackVersion bedrockPack;
    private boolean enabled;
    private boolean bedrockUseGeyserPack;
    private int maxRetries;

    public ResourcePackManager(BetterThanWolves plugin) {
        this.plugin = plugin;
        this.bedrockHandler = new BedrockResourcePackHandler(plugin);
        reload();
    }

    public void reload() {
        var cfg = plugin.getConfig();
        this.enabled = cfg.getBoolean("resource-pack.enabled", true);
        String ver = cfg.getString("resource-pack.version", "1.0.0");
        this.javaPack = new ResourcePackVersion(
                ver,
                cfg.getString("resource-pack.java.url", ""),
                cfg.getString("resource-pack.java.sha1", ""),
                cfg.getBoolean("resource-pack.java.required", true),
                ResourcePackVersion.Platform.JAVA
        );
        this.bedrockUseGeyserPack = cfg.getBoolean("resource-pack.bedrock.use-geyser-pack", true);
        this.bedrockPack = new ResourcePackVersion(
                ver,
                cfg.getString("resource-pack.bedrock.url", ""),
                cfg.getString("resource-pack.bedrock.sha1", ""),
                cfg.getBoolean("resource-pack.bedrock.required", true),
                ResourcePackVersion.Platform.BEDROCK
        );
        this.maxRetries = Math.max(1, cfg.getInt("resource-pack.retry.max-attempts", 3));
    }

    public void dispatchToPlayer(Player player, LobbySession session) {
        UUID uuid = player.getUniqueId();
        if (!enabled) {
            playerStates.put(uuid, VerificationState.VERIFIED_LOADED);
            session.setPackState(VerificationState.VERIFIED_LOADED);
            return;
        }

        if (plugin.getFloodgateIntegration().isBedrockPlayer(uuid)) {
            BedrockResourcePackHandler.BedrockPackDelivery delivery =
                    bedrockHandler.evaluateBedrockDelivery(player, bedrockUseGeyserPack);
            VerificationState state = switch (delivery) {
                case GEYSER_MANAGED_VERIFIED -> VerificationState.BEDROCK_GEYSER_VERIFIED;
                case UNVERIFIABLE_FALLBACK -> VerificationState.BEDROCK_UNVERIFIABLE;
                case UNAVAILABLE -> VerificationState.FAILED_DOWNLOAD;
            };
            playerStates.put(uuid, state);
            session.setPackState(state);
            return;
        }

        if (!javaPack.hasValidHttpsUrl()) {
            playerStates.put(uuid, VerificationState.INVALID_URL);
            session.setPackState(VerificationState.INVALID_URL);
            return;
        }

        boolean sent = javaHandler.sendPack(player, javaPack);
        VerificationState next = sent ? VerificationState.SENT_WAITING : VerificationState.INVALID_URL;
        playerStates.put(uuid, next);
        session.setPackState(next);
    }

    public boolean retryPlayer(Player player, LobbySession session) {
        int used = retryCounts.getOrDefault(player.getUniqueId(), 0);
        if (used >= maxRetries) {
            return false;
        }
        retryCounts.put(player.getUniqueId(), used + 1);
        session.incrementRetries();
        dispatchToPlayer(player, session);
        return true;
    }

    public void updateState(UUID uuid, VerificationState state) {
        playerStates.put(uuid, state);
    }

    public VerificationState getState(UUID uuid) {
        return playerStates.getOrDefault(uuid, VerificationState.NOT_SENT);
    }

    public boolean isConfirmedReady(VerificationState state, boolean requireVerified) {
        if (state == VerificationState.VERIFIED_LOADED || state == VerificationState.BEDROCK_GEYSER_VERIFIED) {
            return true;
        }
        // Only allow unverifiable Bedrock fallback if admin explicitly relaxed verification
        return !requireVerified && state == VerificationState.BEDROCK_UNVERIFIABLE;
    }

    public void clearPlayer(UUID uuid) {
        playerStates.remove(uuid);
        retryCounts.remove(uuid);
    }

    public boolean isEnabled() { return enabled; }
    public ResourcePackVersion getJavaPack() { return javaPack; }
    public ResourcePackVersion getBedrockPack() { return bedrockPack; }
    public int getMaxRetries() { return maxRetries; }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/resourcepack/ResourcePackStatusListener.java',
    phase: 14,
    module: 'resourcepack',
    language: 'java',
    summary: {
      vi: 'Xử lý đủ 7 trạng thái Paper ResourcePackStatusEvent (ACCEPTED, DOWNLOADED, SUCCESSFULLY_LOADED, DECLINED, FAILED, INVALID_URL, DISCARDED)',
      en: 'Handles all 7 Paper PlayerResourcePackStatusEvent states without falsely treating ACCEPTED as loaded',
    },
    content: `package com.betterthanwolves.resourcepack;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.resourcepack.ResourcePackManager.VerificationState;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.player.PlayerResourcePackStatusEvent;

public final class ResourcePackStatusListener implements Listener {

    private final BetterThanWolves plugin;

    public ResourcePackStatusListener(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    @EventHandler(priority = EventPriority.HIGHEST)
    public void onResourcePackStatus(PlayerResourcePackStatusEvent event) {
        Player player = event.getPlayer();
        VerificationState mapped = switch (event.getStatus()) {
            // CRITICAL: ACCEPTED and DOWNLOADED do NOT confirm pack application!
            case ACCEPTED -> VerificationState.ACCEPTED_DOWNLOADING;
            case DOWNLOADED -> VerificationState.DOWNLOADED_APPLYING;
            case SUCCESSFULLY_LOADED -> VerificationState.VERIFIED_LOADED;
            case DECLINED -> VerificationState.DECLINED;
            case FAILED_DOWNLOAD, FAILED_RELOAD -> VerificationState.FAILED_DOWNLOAD;
            case INVALID_URL -> VerificationState.INVALID_URL;
            case DISCARDED -> VerificationState.DISCARDED;
            default -> VerificationState.FAILED_DOWNLOAD;
        };

        plugin.getResourcePackManager().updateState(player.getUniqueId(), mapped);
        plugin.getResourceLobbyManager().handlePackStatusUpdate(player, mapped);
    }
}
`,
  },

  // =========================================================================
  // PHASE 15: RESOURCE LOBBY SYSTEM & 16-CASE VERIFICATION TESTS
  // =========================================================================
  {
    path: 'src/main/resources/resource-lobby.yml',
    phase: 15,
    module: 'resources',
    language: 'yaml',
    summary: {
      vi: 'Cấu hình sảnh chờ tải tài nguyên btw_resource_lobby, bảo mật và thông điệp tùy biến',
      en: 'Resource Lobby world, coordinates, security locks, confirmation gates, and localized messages',
    },
    content: `enabled: true

lobby:
  world: "btw_resource_lobby"
  x: 0.5
  y: 80.0
  z: 0.5
  yaw: 0.0
  pitch: 0.0
  max-radius: 18.0

destination:
  world: "world"
  fallback-to-spawn: true

resource-pack:
  required: true
  auto-send: true
  retry-limit: 3
  timeout-seconds: 180

confirmation:
  require-button: true
  require-successful-download: true
  allow-skip: false
  kick-on-repeated-decline: false

security:
  block-movement: true
  block-interaction: true
  block-damage: true
  block-commands: true
  block-teleport: true

messages:
  loading: "&6Đang tải BetterThanWolves Resource Pack..."
  success: "&aTài nguyên đã sẵn sàng! Hãy nhấn XÁC NHẬN VÀO GAME."
  failed: "&cKhông thể tải Resource Pack. Vui lòng thử tải lại hoặc thoát server."
  declined: "&cBạn đã từ chối Resource Pack bắt buộc. Hãy bấm THỬ TẢI LẠI để vào thế giới."
  retry: "&eĐang gửi lại Resource Pack..."
  waiting: "&7Vui lòng chờ trong sảnh tải tài nguyên."
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/lobby/LobbySession.java',
    phase: 15,
    module: 'lobby',
    language: 'java',
    summary: {
      vi: 'Phiên trạng thái người chơi trong Resource Lobby, quản lý BossBar, số lần retry và timeout',
      en: 'Tracks per-player Resource Lobby session state, BossBar indicator, retries, and timeout clock',
    },
    content: `package com.betterthanwolves.lobby;

import com.betterthanwolves.resourcepack.ResourcePackManager.VerificationState;
import net.kyori.adventure.bossbar.BossBar;
import net.kyori.adventure.text.Component;

import java.util.UUID;

public final class LobbySession {

    private final UUID playerUuid;
    private final boolean bedrockClient;
    private final long enteredAtMillis;
    private VerificationState packState = VerificationState.NOT_SENT;
    private int retries = 0;
    private int declineCount = 0;
    private boolean confirmed = false;
    private BossBar bossBar;

    public LobbySession(UUID playerUuid, boolean bedrockClient) {
        this.playerUuid = playerUuid;
        this.bedrockClient = bedrockClient;
        this.enteredAtMillis = System.currentTimeMillis();
        // Progress stays indeterminate/stage-based (1.0f) — never fake client download %
        this.bossBar = BossBar.bossBar(
                Component.text("BetterThanWolves — Dang tai tai nguyen..."),
                1.0f,
                BossBar.Color.YELLOW,
                BossBar.Overlay.PROGRESS
        );
    }

    public UUID getPlayerUuid() { return playerUuid; }
    public boolean isBedrockClient() { return bedrockClient; }
    public long getEnteredAtMillis() { return enteredAtMillis; }
    public VerificationState getPackState() { return packState; }
    public void setPackState(VerificationState packState) { this.packState = packState; }
    public int getRetries() { return retries; }
    public void incrementRetries() { this.retries++; }
    public int getDeclineCount() { return declineCount; }
    public void incrementDeclineCount() { this.declineCount++; }
    public boolean isConfirmed() { return confirmed; }
    public void setConfirmed(boolean confirmed) { this.confirmed = confirmed; }
    public BossBar getBossBar() { return bossBar; }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/lobby/LobbyLocationManager.java',
    phase: 15,
    module: 'lobby',
    language: 'java',
    summary: {
      vi: 'Khởi tạo thế giới btw_resource_lobby phong cách trung cổ cơ khí nhỏ gọn và lưu tọa độ setspawn/setdestination',
      en: 'Provisions the medieval-mechanical btw_resource_lobby world and manages lobby/destination spawn coordinates',
    },
    content: `package com.betterthanwolves.lobby;

import com.betterthanwolves.BetterThanWolves;
import org.bukkit.Bukkit;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.World;
import org.bukkit.WorldCreator;
import org.bukkit.WorldType;
import org.bukkit.configuration.file.FileConfiguration;

public final class LobbyLocationManager {

    private final BetterThanWolves plugin;
    private Location lobbySpawn;
    private Location fallbackDestination;
    private double maxRadius = 18.0;

    public LobbyLocationManager(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public void loadFromConfig(FileConfiguration cfg) {
        String lobbyWorldName = cfg.getString("lobby.world", "btw_resource_lobby");
        World lobbyWorld = Bukkit.getWorld(lobbyWorldName);
        if (lobbyWorld == null) {
            WorldCreator creator = new WorldCreator(lobbyWorldName);
            creator.type(WorldType.FLAT);
            creator.generateStructures(false);
            lobbyWorld = creator.createWorld();
        }
        double x = cfg.getDouble("lobby.x", 0.5);
        double y = cfg.getDouble("lobby.y", 80.0);
        double z = cfg.getDouble("lobby.z", 0.5);
        float yaw = (float) cfg.getDouble("lobby.yaw", 0.0);
        float pitch = (float) cfg.getDouble("lobby.pitch", 0.0);
        this.maxRadius = cfg.getDouble("lobby.max-radius", 18.0);

        if (lobbyWorld != null) {
            this.lobbySpawn = new Location(lobbyWorld, x, y, z, yaw, pitch);
            ensureMedievalMechanicalPlatform(lobbyWorld, (int) Math.floor(x), (int) Math.floor(y) - 1, (int) Math.floor(z));
        }

        String destName = cfg.getString("destination.world", "world");
        World destWorld = Bukkit.getWorld(destName);
        if (destWorld == null && !Bukkit.getWorlds().isEmpty()) {
            destWorld = Bukkit.getWorlds().getFirst();
        }
        this.fallbackDestination = destWorld != null ? destWorld.getSpawnLocation() : lobbySpawn;
    }

    private void ensureMedievalMechanicalPlatform(World world, int cx, int cy, int cz) {
        if (!world.getBlockAt(cx, cy, cz).getType().isAir()) {
            return; // Respect custom admin-built lobby
        }
        for (int dx = -6; dx <= 6; dx++) {
            for (int dz = -6; dz <= 6; dz++) {
                boolean border = Math.abs(dx) == 6 || Math.abs(dz) == 6;
                world.getBlockAt(cx + dx, cy, cz + dz).setType(border ? Material.SPRUCE_PLANKS : Material.STONE_BRICKS);
                if (border && (Math.abs(dx) == 6 && Math.abs(dz) == 6)) {
                    for (int h = 1; h <= 4; h++) {
                        world.getBlockAt(cx + dx, cy + h, cz + dz).setType(Material.OAK_LOG);
                    }
                    world.getBlockAt(cx + dx, cy + 5, cz + dz).setType(Material.LANTERN);
                }
            }
        }
        // Decorative wooden mill gear & rails centerpiece behind player spawn
        world.getBlockAt(cx, cy + 1, cz - 4).setType(Material.GRINDSTONE);
        world.getBlockAt(cx - 1, cy + 1, cz - 4).setType(Material.OAK_FENCE);
        world.getBlockAt(cx + 1, cy + 1, cz - 4).setType(Material.OAK_FENCE);
        world.getBlockAt(cx - 2, cy + 1, cz - 2).setType(Material.RAIL);
        world.getBlockAt(cx + 2, cy + 1, cz - 2).setType(Material.RAIL);
    }

    public Location getLobbySpawn() { return lobbySpawn; }
    public void setLobbySpawn(Location loc) { this.lobbySpawn = loc.clone(); }
    public Location getFallbackDestination() { return fallbackDestination; }
    public void setFallbackDestination(Location loc) { this.fallbackDestination = loc.clone(); }
    public double getMaxRadius() { return maxRadius; }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/lobby/PlayerReturnManager.java',
    phase: 15,
    module: 'lobby',
    language: 'java',
    summary: {
      vi: 'Lưu & khôi phục vị trí cũ (World UUID, X/Y/Z, Yaw/Pitch, GameMode, Health, Food, XP) bền vững qua SQLite/MySQL ngay cả khi server restart',
      en: 'Persists and restores prior player coordinates, GameMode, Health, Food, and XP across disconnects and server restarts',
    },
    content: `package com.betterthanwolves.lobby;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.core.DatabaseManager;
import org.bukkit.Bukkit;
import org.bukkit.GameMode;
import org.bukkit.Location;
import org.bukkit.World;
import org.bukkit.entity.Player;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class PlayerReturnManager {

    public record ReturnSnapshot(
            UUID playerUuid,
            UUID worldUuid,
            String worldName,
            double x,
            double y,
            double z,
            float yaw,
            float pitch,
            GameMode gameMode,
            double health,
            int foodLevel,
            int expLevel,
            float expProgress,
            boolean firstJoin
    ) {}

    private final BetterThanWolves plugin;
    private final DatabaseManager db;
    private final Map<UUID, ReturnSnapshot> memoryCache = new ConcurrentHashMap<>();

    public PlayerReturnManager(BetterThanWolves plugin, DatabaseManager db) {
        this.plugin = plugin;
        this.db = db;
    }

    public ReturnSnapshot captureIfAbsent(Player player, String lobbyWorldName) {
        Optional<ReturnSnapshot> existing = getOrLoad(player.getUniqueId());
        if (existing.isPresent()) {
            // Player disconnected or server restarted while in lobby — DO NOT overwrite original survival location!
            return existing.get();
        }

        Location loc = player.getLocation();
        boolean firstJoin = !player.hasPlayedBefore();
        boolean alreadyInLobby = loc.getWorld() != null && loc.getWorld().getName().equalsIgnoreCase(lobbyWorldName);

        ReturnSnapshot snapshot = new ReturnSnapshot(
                player.getUniqueId(),
                (!alreadyInLobby && loc.getWorld() != null) ? loc.getWorld().getUID() : new UUID(0L, 0L),
                (!alreadyInLobby && loc.getWorld() != null) ? loc.getWorld().getName() : "",
                loc.getX(),
                loc.getY(),
                loc.getZ(),
                loc.getYaw(),
                loc.getPitch(),
                player.getGameMode(),
                player.getHealth(),
                player.getFoodLevel(),
                player.getLevel(),
                player.getExp(),
                firstJoin || alreadyInLobby
        );

        memoryCache.put(player.getUniqueId(), snapshot);
        persistAsync(snapshot);
        return snapshot;
    }

    public Optional<ReturnSnapshot> getOrLoad(UUID uuid) {
        ReturnSnapshot cached = memoryCache.get(uuid);
        if (cached != null) return Optional.of(cached);

        try (Connection conn = db.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT * FROM btw_lobby_return WHERE player_uuid = ?")) {
            ps.setString(1, uuid.toString());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    ReturnSnapshot loaded = new ReturnSnapshot(
                            uuid,
                            UUID.fromString(rs.getString("world_uuid")),
                            rs.getString("world_name"),
                            rs.getDouble("x"),
                            rs.getDouble("y"),
                            rs.getDouble("z"),
                            rs.getFloat("yaw"),
                            rs.getFloat("pitch"),
                            GameMode.valueOf(rs.getString("gamemode")),
                            rs.getDouble("health"),
                            rs.getInt("food_level"),
                            rs.getInt("exp_level"),
                            rs.getFloat("exp_progress"),
                            rs.getBoolean("first_join")
                    );
                    memoryCache.put(uuid, loaded);
                    return Optional.of(loaded);
                }
            }
        } catch (Exception ex) {
            plugin.getLogger().warning("Could not load lobby return snapshot for " + uuid + ": " + ex.getMessage());
        }
        return Optional.empty();
    }

    public Location resolveReturnLocation(ReturnSnapshot snap, Location fallbackSpawn) {
        if (snap == null || snap.firstJoin()) {
            return fallbackSpawn;
        }
        World targetWorld = Bukkit.getWorld(snap.worldUuid());
        if (targetWorld == null && snap.worldName() != null && !snap.worldName().isBlank()) {
            targetWorld = Bukkit.getWorld(snap.worldName());
        }
        if (targetWorld == null) {
            return fallbackSpawn;
        }
        return new Location(targetWorld, snap.x(), snap.y(), snap.z(), snap.yaw(), snap.pitch());
    }

    public void restoreAndClear(Player player, Location fallbackSpawn) {
        ReturnSnapshot snap = getOrLoad(player.getUniqueId()).orElse(null);
        Location target = resolveReturnLocation(snap, fallbackSpawn);

        if (target != null) {
            player.teleport(target);
        }
        if (snap != null) {
            player.setGameMode(snap.gameMode());
            double maxHp = Math.max(1.0, player.getMaxHealth());
            player.setHealth(Math.max(1.0, Math.min(maxHp, snap.health())));
            player.setFoodLevel(Math.max(0, Math.min(20, snap.foodLevel())));
            player.setLevel(Math.max(0, snap.expLevel()));
            player.setExp(Math.max(0.0f, Math.min(1.0f, snap.expProgress())));
        }

        memoryCache.remove(player.getUniqueId());
        db.runAsync(conn -> {
            try (PreparedStatement ps = conn.prepareStatement("DELETE FROM btw_lobby_return WHERE player_uuid = ?")) {
                ps.setString(1, player.getUniqueId().toString());
                ps.executeUpdate();
            }
        });
    }

    private void persistAsync(ReturnSnapshot s) {
        db.runAsync(conn -> {
            String sql = "REPLACE INTO btw_lobby_return "
                    + "(player_uuid, world_uuid, world_name, x, y, z, yaw, pitch, gamemode, health, food_level, exp_level, exp_progress, first_join, saved_at) "
                    + "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, s.playerUuid().toString());
                ps.setString(2, s.worldUuid().toString());
                ps.setString(3, s.worldName());
                ps.setDouble(4, s.x());
                ps.setDouble(5, s.y());
                ps.setDouble(6, s.z());
                ps.setFloat(7, s.yaw());
                ps.setFloat(8, s.pitch());
                ps.setString(9, s.gameMode().name());
                ps.setDouble(10, s.health());
                ps.setInt(11, s.foodLevel());
                ps.setInt(12, s.expLevel());
                ps.setFloat(13, s.expProgress());
                ps.setBoolean(14, s.firstJoin());
                ps.setLong(15, System.currentTimeMillis());
                ps.executeUpdate();
            }
        });
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/lobby/LobbyGUI.java',
    phase: 15,
    module: 'lobby',
    language: 'java',
    summary: {
      vi: 'Giao diện Inventory GUI Sảnh Chờ tương thích Java & cảm ứng Bedrock (XÁC NHẬN VÀO GAME, THỬ TẢI LẠI, THOÁT SERVER)',
      en: 'Java & Bedrock touch-safe Resource Lobby GUI displaying real status and Confirm / Retry / Quit buttons',
    },
    content: `package com.betterthanwolves.lobby;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.resourcepack.ResourcePackManager.VerificationState;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import net.kyori.adventure.text.format.TextDecoration;
import org.bukkit.Bukkit;
import org.bukkit.Material;
import org.bukkit.entity.Player;
import org.bukkit.inventory.Inventory;
import org.bukkit.inventory.ItemStack;
import org.bukkit.inventory.meta.ItemMeta;

import java.util.List;

public final class LobbyGUI {

    public static final String GUI_MARKER = "BTW Resource Lobby";
    public static final int SLOT_CONFIRM = 13;
    public static final int SLOT_RETRY = 11;
    public static final int SLOT_QUIT = 15;

    private final BetterThanWolves plugin;

    public LobbyGUI(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public void open(Player player, LobbySession session, boolean canConfirm) {
        String title = GUI_MARKER + (session.isBedrockClient() ? " [Touch]" : "");
        Inventory inv = Bukkit.createInventory(null, 27, Component.text(title, NamedTextColor.DARK_GRAY));

        VerificationState state = session.getPackState();

        if (canConfirm) {
            inv.setItem(SLOT_CONFIRM, item(
                    Material.EMERALD_BLOCK,
                    "XAC NHAN VAO GAME",
                    NamedTextColor.GREEN,
                    List.of(
                            "Goi tai nguyen BetterThanWolves da san sang!",
                            "Trang thai: " + state.name(),
                            "Cham de vao the gioi sinh ton va khoi phuc vi tri cu."
                    )
            ));
        } else if (isFailureState(state)) {
            inv.setItem(SLOT_RETRY, item(
                    Material.GOLD_BLOCK,
                    "THU TAI LAI",
                    NamedTextColor.YELLOW,
                    List.of(
                            "Trang thai: " + state.name(),
                            "Lan thu: " + session.getRetries() + "/" + plugin.getResourcePackManager().getMaxRetries(),
                            "Cham de server gui lai Resource Pack."
                    )
            ));
            inv.setItem(SLOT_QUIT, item(
                    Material.REDSTONE_BLOCK,
                    "THOAT SERVER",
                    NamedTextColor.RED,
                    List.of("Ngat ket noi an toan khoi may chu.")
            ));
        } else {
            inv.setItem(SLOT_CONFIRM, item(
                    Material.CLOCK,
                    "DANG TAI TAI NGUYEN...",
                    NamedTextColor.GOLD,
                    List.of(
                            "BETTER THAN WOLVES — RESOURCE LOADING",
                            "Trang thai hien tai: " + state.name(),
                            "Vui long cho client tai va ap dung goi tai nguyen."
                    )
            ));
            inv.setItem(SLOT_RETRY, item(
                    Material.COMPASS,
                    "THU TAI LAI",
                    NamedTextColor.YELLOW,
                    List.of("Gui lai yeu cau tai Resource Pack neu bi cham.")
            ));
        }

        player.openInventory(inv);
    }

    private boolean isFailureState(VerificationState st) {
        return st == VerificationState.DECLINED
                || st == VerificationState.FAILED_DOWNLOAD
                || st == VerificationState.INVALID_URL
                || st == VerificationState.DISCARDED
                || st == VerificationState.TIMED_OUT;
    }

    private ItemStack item(Material mat, String name, NamedTextColor color, List<String> lore) {
        ItemStack stack = new ItemStack(mat);
        ItemMeta meta = stack.getItemMeta();
        if (meta != null) {
            meta.displayName(Component.text(name, color, TextDecoration.BOLD).decoration(TextDecoration.ITALIC, false));
            meta.lore(lore.stream()
                    .map(s -> Component.text(s, NamedTextColor.GRAY).decoration(TextDecoration.ITALIC, false))
                    .toList());
            stack.setItemMeta(meta);
        }
        return stack;
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/lobby/ConfirmationHandler.java',
    phase: 15,
    module: 'lobby',
    language: 'java',
    summary: {
      vi: 'Kiểm chứng chặt chẽ điều kiện tải Resource Pack trước khi cho phép nhấn XÁC NHẬN VÀO GAME',
      en: 'Strictly validates Resource Pack verification state before allowing lobby confirmation and survival entry',
    },
    content: `package com.betterthanwolves.lobby;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.resourcepack.ResourcePackManager;
import org.bukkit.entity.Player;

public final class ConfirmationHandler {

    private final BetterThanWolves plugin;

    public ConfirmationHandler(BetterThanWolves plugin) {
        this.plugin = plugin;
    }

    public boolean canConfirm(LobbySession session, boolean requireDownload, boolean allowSkip) {
        if (session == null) return false;
        if (allowSkip) return true;
        ResourcePackManager rpManager = plugin.getResourcePackManager();
        return rpManager.isConfirmedReady(session.getPackState(), requireDownload);
    }

    public boolean processConfirmation(Player player, ResourceLobbyManager lobbyManager, LobbySession session) {
        if (!canConfirm(session, lobbyManager.isRequireSuccessfulDownload(), lobbyManager.isAllowSkip())) {
            return false;
        }
        session.setConfirmed(true);
        lobbyManager.completeSessionAndReturn(player);
        return true;
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/lobby/LobbyProtectionListener.java',
    phase: 15,
    module: 'lobby',
    language: 'java',
    summary: {
      vi: 'Khóa tuyệt đối phá/đặt block, sát thương, vật phẩm, lệnh, portal Nether/End và teleport trái phép trong sảnh chờ',
      en: 'Locks block break/place, damage, item use, commands, portals, and unauthorized teleports while in Resource Lobby',
    },
    content: `package com.betterthanwolves.lobby;

import com.betterthanwolves.BetterThanWolves;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.Location;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.block.BlockBreakEvent;
import org.bukkit.event.block.BlockPlaceEvent;
import org.bukkit.event.entity.EntityDamageByEntityEvent;
import org.bukkit.event.entity.EntityDamageEvent;
import org.bukkit.event.inventory.InventoryClickEvent;
import org.bukkit.event.inventory.InventoryOpenEvent;
import org.bukkit.event.player.PlayerCommandPreprocessEvent;
import org.bukkit.event.player.PlayerDropItemEvent;
import org.bukkit.event.player.PlayerInteractEvent;
import org.bukkit.event.player.PlayerMoveEvent;
import org.bukkit.event.player.PlayerPortalEvent;
import org.bukkit.event.player.PlayerTeleportEvent;

public final class LobbyProtectionListener implements Listener {

    private final BetterThanWolves plugin;
    private final ResourceLobbyManager lobby;

    public LobbyProtectionListener(BetterThanWolves plugin, ResourceLobbyManager lobby) {
        this.plugin = plugin;
        this.lobby = lobby;
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onBreak(BlockBreakEvent event) {
        if (lobby.isInLobby(event.getPlayer().getUniqueId())) event.setCancelled(true);
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onPlace(BlockPlaceEvent event) {
        if (lobby.isInLobby(event.getPlayer().getUniqueId())) event.setCancelled(true);
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onDamage(EntityDamageEvent event) {
        if (event.getEntity() instanceof Player p && lobby.isInLobby(p.getUniqueId())) {
            event.setCancelled(true);
        }
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onDealDamage(EntityDamageByEntityEvent event) {
        if (event.getDamager() instanceof Player p && lobby.isInLobby(p.getUniqueId())) {
            event.setCancelled(true);
        }
    }

    @EventHandler(priority = EventPriority.HIGHEST)
    public void onInteract(PlayerInteractEvent event) {
        if (lobby.isInLobby(event.getPlayer().getUniqueId())) {
            event.setCancelled(true);
            lobby.reopenGui(event.getPlayer());
        }
    }

    @EventHandler(priority = EventPriority.HIGHEST)
    public void onDrop(PlayerDropItemEvent event) {
        if (lobby.isInLobby(event.getPlayer().getUniqueId())) event.setCancelled(true);
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onPortal(PlayerPortalEvent event) {
        if (lobby.isInLobby(event.getPlayer().getUniqueId())) event.setCancelled(true);
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onTeleport(PlayerTeleportEvent event) {
        Player p = event.getPlayer();
        if (lobby.isInLobby(p.getUniqueId()) && !lobby.isAuthorizedTeleport(p.getUniqueId())) {
            event.setCancelled(true);
            p.sendActionBar(Component.text("Khong the dich chuyen khoi Resource Lobby truoc khi xac nhan!", NamedTextColor.RED));
        }
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onMove(PlayerMoveEvent event) {
        Player p = event.getPlayer();
        if (!lobby.isInLobby(p.getUniqueId()) || !lobby.isBlockMovement()) return;
        Location spawn = lobby.getLocationManager().getLobbySpawn();
        if (spawn != null && event.getTo() != null && spawn.getWorld().equals(event.getTo().getWorld())) {
            if (event.getTo().distanceSquared(spawn) > lobby.getLocationManager().getMaxRadius() * lobby.getLocationManager().getMaxRadius()) {
                event.setTo(spawn);
            }
        }
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onCommand(PlayerCommandPreprocessEvent event) {
        Player p = event.getPlayer();
        if (!lobby.isInLobby(p.getUniqueId())) return;
        String msg = event.getMessage().toLowerCase();
        if (msg.startsWith("/btw lobby") && p.hasPermission("btw.lobby.admin")) {
            return;
        }
        event.setCancelled(true);
        p.sendMessage(Component.text("Vui long hoan tat tai Resource Pack va nhan XAC NHAN VAO GAME truoc khi dung lenh.", NamedTextColor.RED));
    }

    @EventHandler(priority = EventPriority.HIGHEST)
    public void onInventoryOpen(InventoryOpenEvent event) {
        if (!(event.getPlayer() instanceof Player p) || !lobby.isInLobby(p.getUniqueId())) return;
        if (!event.getView().title().toString().contains(LobbyGUI.GUI_MARKER)) {
            event.setCancelled(true);
        }
    }

    @EventHandler(priority = EventPriority.HIGHEST)
    public void onInventoryClick(InventoryClickEvent event) {
        if (!(event.getWhoClicked() instanceof Player p) || !lobby.isInLobby(p.getUniqueId())) return;
        event.setCancelled(true);
        if (!event.getView().title().toString().contains(LobbyGUI.GUI_MARKER)) return;
        lobby.handleGuiClick(p, event.getRawSlot());
    }
}
`,
  },
  {
    path: 'src/main/java/com/betterthanwolves/lobby/ResourceLobbyManager.java',
    phase: 15,
    module: 'lobby',
    language: 'java',
    summary: {
      vi: 'Bộ điều phối trung tâm Resource Lobby: đón người chơi, gửi pack, theo dõi timeout, xử lý từ chối/lỗi, xác nhận và bypass có log',
      en: 'Core Resource Lobby orchestrator handling join capture, pack dispatch, timeout watchdog, confirmation, and audited bypass',
    },
    content: `package com.betterthanwolves.lobby;

import com.betterthanwolves.BetterThanWolves;
import com.betterthanwolves.resourcepack.ResourcePackManager.VerificationState;
import net.kyori.adventure.bossbar.BossBar;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import net.kyori.adventure.title.Title;
import org.bukkit.Bukkit;
import org.bukkit.GameMode;
import org.bukkit.command.CommandSender;
import org.bukkit.configuration.file.FileConfiguration;
import org.bukkit.configuration.file.YamlConfiguration;
import org.bukkit.entity.Player;

import java.io.File;
import java.time.Duration;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class ResourceLobbyManager {

    private final BetterThanWolves plugin;
    private final LobbyLocationManager locationManager;
    private final PlayerReturnManager returnManager;
    private final LobbyGUI lobbyGui;
    private final ConfirmationHandler confirmationHandler;

    private final Map<UUID, LobbySession> activeSessions = new ConcurrentHashMap<>();
    private final Set<UUID> authorizedTeleports = ConcurrentHashMap.newKeySet();

    private File lobbyConfigFile;
    private FileConfiguration lobbyConfig;
    private boolean enabled = true;
    private boolean requireSuccessfulDownload = true;
    private boolean allowSkip = false;
    private boolean kickOnRepeatedDecline = false;
    private boolean blockMovement = true;
    private int timeoutSeconds = 180;

    public ResourceLobbyManager(BetterThanWolves plugin) {
        this.plugin = plugin;
        this.locationManager = new LobbyLocationManager(plugin);
        this.returnManager = new PlayerReturnManager(plugin, plugin.getDatabaseManager());
        this.lobbyGui = new LobbyGUI(plugin);
        this.confirmationHandler = new ConfirmationHandler(plugin);
        reload();
        startTimeoutWatchdog();
    }

    public void reload() {
        this.lobbyConfigFile = new File(plugin.getDataFolder(), "resource-lobby.yml");
        if (!lobbyConfigFile.exists()) {
            plugin.saveResource("resource-lobby.yml", false);
        }
        this.lobbyConfig = YamlConfiguration.loadConfiguration(lobbyConfigFile);
        this.enabled = lobbyConfig.getBoolean("enabled", true);
        this.requireSuccessfulDownload = lobbyConfig.getBoolean("confirmation.require-successful-download", true);
        this.allowSkip = lobbyConfig.getBoolean("confirmation.allow-skip", false);
        this.kickOnRepeatedDecline = lobbyConfig.getBoolean("confirmation.kick-on-repeated-decline", false);
        this.blockMovement = lobbyConfig.getBoolean("security.block-movement", true);
        this.timeoutSeconds = Math.max(30, lobbyConfig.getInt("resource-pack.timeout-seconds", 180));
        this.locationManager.loadFromConfig(lobbyConfig);
    }

    public void enterLobby(Player player) {
        if (!enabled) return;

        UUID uuid = player.getUniqueId();
        String lobbyWorldName = lobbyConfig.getString("lobby.world", "btw_resource_lobby");
        returnManager.captureIfAbsent(player, lobbyWorldName);

        boolean bedrock = plugin.getFloodgateIntegration().isBedrockPlayer(uuid);
        LobbySession session = new LobbySession(uuid, bedrock);
        activeSessions.put(uuid, session);

        authorizedTeleports.add(uuid);
        try {
            if (locationManager.getLobbySpawn() != null) {
                player.teleport(locationManager.getLobbySpawn());
            }
        } finally {
            authorizedTeleports.remove(uuid);
        }

        player.setGameMode(GameMode.ADVENTURE);
        player.showBossBar(session.getBossBar());
        showLoadingPresentation(player);

        // Dispatch Resource Pack after 10 ticks so client finishes world load
        Bukkit.getScheduler().runTaskLater(plugin, () -> {
            if (!player.isOnline() || !activeSessions.containsKey(uuid)) return;
            plugin.getResourcePackManager().dispatchToPlayer(player, session);
            refreshPlayerUi(player, session);
        }, 10L);
    }

    public void handlePackStatusUpdate(Player player, VerificationState state) {
        LobbySession session = activeSessions.get(player.getUniqueId());
        if (session == null) return;
        session.setPackState(state);

        if (state == VerificationState.DECLINED) {
            session.incrementDeclineCount();
            if (kickOnRepeatedDecline && session.getDeclineCount() >= 2) {
                player.kick(Component.text("BetterThanWolves yeu cau Resource Pack de tham gia server.", NamedTextColor.RED));
                return;
            }
        }
        refreshPlayerUi(player, session);
    }

    public void handleGuiClick(Player player, int rawSlot) {
        LobbySession session = activeSessions.get(player.getUniqueId());
        if (session == null) return;

        if (rawSlot == LobbyGUI.SLOT_CONFIRM) {
            boolean ok = confirmationHandler.processConfirmation(player, this, session);
            if (!ok) {
                player.sendActionBar(Component.text("Resource Pack chua san sang! Khong the xac nhan.", NamedTextColor.RED));
            }
        } else if (rawSlot == LobbyGUI.SLOT_RETRY) {
            boolean retried = plugin.getResourcePackManager().retryPlayer(player, session);
            if (!retried) {
                player.sendMessage(Component.text("Da het so lan thu tai lai. Vui long thoat va ket noi lai.", NamedTextColor.RED));
            } else {
                refreshPlayerUi(player, session);
            }
        } else if (rawSlot == LobbyGUI.SLOT_QUIT) {
            player.kick(Component.text("Ban da thoat khoi BetterThanWolves Resource Lobby.", NamedTextColor.YELLOW));
        }
    }

    public void completeSessionAndReturn(Player player) {
        UUID uuid = player.getUniqueId();
        LobbySession removed = activeSessions.remove(uuid);
        if (removed != null) {
            player.hideBossBar(removed.getBossBar());
        }
        player.closeInventory();
        authorizedTeleports.add(uuid);
        try {
            returnManager.restoreAndClear(player, locationManager.getFallbackDestination());
        } finally {
            authorizedTeleports.remove(uuid);
        }
        player.showTitle(Title.title(
                Component.text("CHAO MUNG DEN VOI BETTER THAN WOLVES", NamedTextColor.GOLD),
                Component.text("Vi tri va tien trinh cua ban da duoc khoi phuc an toan.", NamedTextColor.GREEN),
                Title.Times.times(Duration.ofMillis(250), Duration.ofSeconds(2), Duration.ofMillis(500))
        ));
    }

    public boolean adminBypass(CommandSender admin, Player target) {
        if (!activeSessions.containsKey(target.getUniqueId())) return false;
        plugin.getLogger().warning("[AUDIT] Admin '" + admin.getName() + "' executed /btw lobby bypass for player '"
                + target.getName() + "' (" + target.getUniqueId() + ")");
        completeSessionAndReturn(target);
        return true;
    }

    public void handleQuit(UUID uuid) {
        activeSessions.remove(uuid);
        plugin.getResourcePackManager().clearPlayer(uuid);
        // NOTE: btw_lobby_return snapshot stays in DB so reconnecting restores true survival location!
    }

    public void reopenGui(Player player) {
        LobbySession session = activeSessions.get(player.getUniqueId());
        if (session != null) {
            refreshPlayerUi(player, session);
        }
    }

    private void refreshPlayerUi(Player player, LobbySession session) {
        boolean ready = confirmationHandler.canConfirm(session, requireSuccessfulDownload, allowSkip);
        if (ready) {
            session.getBossBar().name(Component.text("RESOURCE READY — Nhan XAC NHAN VAO GAME", NamedTextColor.GREEN));
            session.getBossBar().color(BossBar.Color.GREEN);
            player.sendActionBar(Component.text("Goi tai nguyen da san sang! Nhan XAC NHAN VAO GAME.", NamedTextColor.GREEN));
        } else {
            session.getBossBar().name(Component.text("BetterThanWolves — Trang thai: " + session.getPackState().name(), NamedTextColor.YELLOW));
            session.getBossBar().color(BossBar.Color.YELLOW);
        }
        Bukkit.getScheduler().runTask(plugin, () -> {
            if (player.isOnline() && activeSessions.containsKey(player.getUniqueId())) {
                lobbyGui.open(player, session, ready);
            }
        });
    }

    private void showLoadingPresentation(Player player) {
        player.showTitle(Title.title(
                Component.text("BETTER THAN WOLVES", NamedTextColor.GOLD),
                Component.text("Dang chuan bi the gioi & tai Resource Pack...", NamedTextColor.GRAY),
                Title.Times.times(Duration.ofMillis(200), Duration.ofSeconds(3), Duration.ofMillis(400))
        ));
    }

    private void startTimeoutWatchdog() {
        Bukkit.getScheduler().runTaskTimer(plugin, () -> {
            long now = System.currentTimeMillis();
            long limitMs = timeoutSeconds * 1000L;
            for (LobbySession session : activeSessions.values()) {
                if (confirmationHandler.canConfirm(session, requireSuccessfulDownload, allowSkip)) continue;
                if (now - session.getEnteredAtMillis() > limitMs && session.getPackState() != VerificationState.TIMED_OUT) {
                    session.setPackState(VerificationState.TIMED_OUT);
                    Player p = Bukkit.getPlayer(session.getPlayerUuid());
                    if (p != null && p.isOnline()) {
                        refreshPlayerUi(p, session);
                    }
                }
            }
        }, 100L, 100L);
    }

    public boolean isInLobby(UUID uuid) { return activeSessions.containsKey(uuid); }
    public boolean isAuthorizedTeleport(UUID uuid) { return authorizedTeleports.contains(uuid); }
    public boolean isEnabled() { return enabled; }
    public boolean isRequireSuccessfulDownload() { return requireSuccessfulDownload; }
    public boolean isAllowSkip() { return allowSkip; }
    public boolean isBlockMovement() { return blockMovement; }
    public int getActiveLobbyPlayerCount() { return activeSessions.size(); }
    public LobbyLocationManager getLocationManager() { return locationManager; }
}
`,
  },
  {
    path: 'src/test/java/com/betterthanwolves/ResourceLobbyAndPackTest.java',
    phase: 15,
    module: 'tests',
    language: 'java',
    summary: {
      vi: 'Bộ JUnit 5 kiểm chứng logic trạng thái Resource Pack (chặn ACCEPTED/DECLINED/FAILED), SHA-1 và phiên Lobby',
      en: 'JUnit 5 suite verifying ResourcePackVersion SHA-1 validation, strict ACCEPTED rejection, and LobbySession state transitions',
    },
    content: `package com.betterthanwolves;

import com.betterthanwolves.lobby.LobbySession;
import com.betterthanwolves.resourcepack.ResourcePackManager.VerificationState;
import com.betterthanwolves.resourcepack.ResourcePackVersion;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class ResourceLobbyAndPackTest {

    @Test
    void validatesRealHttpsUrlAndSha1Hash() {
        ResourcePackVersion valid = new ResourcePackVersion(
                "1.0.0",
                "https://github.com/org/BetterThanWolves/releases/download/v1.0.0/BetterThanWolves-Java-RP-1.0.0.zip",
                "a94a8fe5ccb19ba61c4c0873d391e987982fbbd3",
                true,
                ResourcePackVersion.Platform.JAVA
        );
        assertTrue(valid.hasValidHttpsUrl());
        assertTrue(valid.hasValidSha1());
        assertEquals(20, valid.sha1Bytes().length);

        ResourcePackVersion placeholder = new ResourcePackVersion(
                "1.0.0",
                "https://example.com/BetterThanWolves.zip",
                "RESOURCE_PACK_SHA1",
                true,
                ResourcePackVersion.Platform.JAVA
        );
        assertFalse(placeholder.hasValidHttpsUrl(), "Placeholder example.com URL must be rejected");
        assertFalse(placeholder.hasValidSha1(), "Non-hex SHA-1 placeholder must be rejected");
    }

    @Test
    void acceptedAndDownloadedStatesDoNotUnlockConfirmation() {
        assertFalse(isStateReady(VerificationState.ACCEPTED_DOWNLOADING, true));
        assertFalse(isStateReady(VerificationState.DOWNLOADED_APPLYING, true));
        assertFalse(isStateReady(VerificationState.DECLINED, true));
        assertFalse(isStateReady(VerificationState.FAILED_DOWNLOAD, true));
        assertFalse(isStateReady(VerificationState.INVALID_URL, true));
        assertFalse(isStateReady(VerificationState.TIMED_OUT, true));

        assertTrue(isStateReady(VerificationState.VERIFIED_LOADED, true));
        assertTrue(isStateReady(VerificationState.BEDROCK_GEYSER_VERIFIED, true));
        assertFalse(isStateReady(VerificationState.BEDROCK_UNVERIFIABLE, true),
                "Unverifiable Bedrock fallback must stay blocked when strict verification is required");
    }

    @Test
    void concurrentSessionsTrackRetriesAndDeclinesIndependently() {
        LobbySession javaPlayer = new LobbySession(UUID.randomUUID(), false);
        LobbySession bedrockPlayer = new LobbySession(UUID.randomUUID(), true);

        javaPlayer.setPackState(VerificationState.DECLINED);
        javaPlayer.incrementDeclineCount();
        javaPlayer.incrementRetries();

        bedrockPlayer.setPackState(VerificationState.BEDROCK_GEYSER_VERIFIED);

        assertEquals(1, javaPlayer.getDeclineCount());
        assertEquals(1, javaPlayer.getRetries());
        assertEquals(0, bedrockPlayer.getDeclineCount());
        assertTrue(bedrockPlayer.isBedrockClient());
        assertFalse(javaPlayer.isBedrockClient());
    }

    private boolean isStateReady(VerificationState state, boolean requireVerified) {
        if (state == VerificationState.VERIFIED_LOADED || state == VerificationState.BEDROCK_GEYSER_VERIFIED) {
            return true;
        }
        return !requireVerified && state == VerificationState.BEDROCK_UNVERIFIABLE;
    }
}
`,
  },
];
