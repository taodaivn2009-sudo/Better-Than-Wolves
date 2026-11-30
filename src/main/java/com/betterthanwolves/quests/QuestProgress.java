package com.betterthanwolves.quests;

public final class QuestProgress {

    private final String questId;
    private int progress;
    private final int target;
    private boolean completed;

    public QuestProgress(String questId, int progress, int target, boolean completed) {
        this.questId = questId;
        this.progress = progress;
        this.target = Math.max(1, target);
        this.completed = completed;
    }

    public boolean increment(int delta) {
        if (completed) return false;
        progress = Math.min(target, progress + Math.max(1, delta));
        if (progress >= target) {
            completed = true;
            return true;
        }
        return false;
    }

    public String getQuestId() { return questId; }
    public int getProgress() { return progress; }
    public int getTarget() { return target; }
    public boolean isCompleted() { return completed; }
}
