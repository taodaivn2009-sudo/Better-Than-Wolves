package com.betterthanwolves;

import com.betterthanwolves.core.PlayerDataManager;
import com.betterthanwolves.quests.QuestProgress;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class ProgressionSurvivalTest {

    @Test
    void playerProfilePreservesAgeAndTechAcrossLifecycle() {
        PlayerDataManager.PlayerProfile profile = new PlayerDataManager.PlayerProfile(UUID.randomUUID(), "EngineerVN", "vi");
        profile.setCurrentAge(4);
        profile.addUnlockedTech("age4_industrial");
        profile.addTechXp(650L);
        profile.incrementStat("steel_smelted", 16);

        assertEquals(4, profile.getCurrentAge());
        assertTrue(profile.hasTech("age4_industrial"));
        assertEquals(650L, profile.getTechXp());
        assertEquals(16L, profile.getProductionStats().get("steel_smelted"));
    }

    @Test
    void questProgressCompletesOnceAndStaysPermanent() {
        QuestProgress qp = new QuestProgress("q_age2_hemp", 0, 24, false);
        assertFalse(qp.increment(12));
        assertTrue(qp.increment(12));
        assertTrue(qp.isCompleted());
        assertFalse(qp.increment(5), "Completed quest must not re-trigger rewards");
    }
}
