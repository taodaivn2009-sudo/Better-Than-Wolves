import java.time.Instant

plugins {
    java
    id("com.gradleup.shadow") version "8.3.6"
}

group = "com.betterthanwolves"
version = (findProperty("pluginVersion") as String?) ?: "1.0.0"

java {
    toolchain.languageVersion.set(JavaLanguageVersion.of(21))
}

repositories {
    mavenCentral()
    maven("https://repo.papermc.io/repository/maven-public/")
}

dependencies {
    compileOnly("io.papermc.paper:paper-api:1.21.4-R0.1-SNAPSHOT")

    implementation("com.zaxxer:HikariCP:6.2.1") {
        exclude(group = "org.slf4j")
    }
    implementation("org.xerial:sqlite-jdbc:3.47.1.0")
    implementation("org.mariadb.jdbc:mariadb-java-client:3.5.1")

    testImplementation("io.papermc.paper:paper-api:1.21.4-R0.1-SNAPSHOT")
    testImplementation(platform("org.junit:junit-bom:5.11.4"))
    testImplementation("org.junit.jupiter:junit-jupiter")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks {
    register("printVersion") {
        doLast { println(project.version) }
    }

    processResources {
        filteringCharset = "UTF-8"
        val props = mapOf(
            "version" to project.version.toString(),
            "buildTimestamp" to Instant.now().toString(),
            "gitCommit" to (System.getenv("GITHUB_SHA")?.take(8) ?: "local-dev")
        )
        inputs.properties(props)
        filesMatching(listOf("build-info.properties", "plugin.yml")) {
            expand(props)
        }
    }

    compileJava {
        options.encoding = "UTF-8"
        options.release.set(21)
    }

    jar {
        archiveBaseName.set("BetterThanWolves")
        archiveVersion.set(project.version.toString())
        archiveClassifier.set("thin")
    }

    shadowJar {
        archiveBaseName.set("BetterThanWolves")
        archiveVersion.set(project.version.toString())
        archiveClassifier.set("")
        relocate("com.zaxxer.hikari", "com.betterthanwolves.libs.hikari")
    }

    build {
        dependsOn(shadowJar)
    }

    test {
        useJUnitPlatform()
    }
}
