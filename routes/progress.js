const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const Progress = require("../models/Progress");

// ── GET /api/progress  — get logged-in user's full progress ──
router.get("/", protect, async (req, res) => {
  try {
    let progress = await Progress.findOne({ user: req.user._id }).populate(
      "moduleProgress.module",
      "title level"
    );

    if (!progress) {
      progress = await Progress.create({ user: req.user._id });
    }

    res.json({
      completedModules: progress.completedModules,
      totalModules: progress.totalModules,
      completedExercises: progress.completedExercises,
      totalExercises: progress.totalExercises,
      streak: progress.streak,
      score: progress.score,
      moduleProgress: progress.moduleProgress.map((mp) => ({
        title: mp.title,
        percent: mp.percent,
        completedAt: mp.completedAt,
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching progress" });
  }
});

// ── PUT /api/progress/reset  — reset user's progress ──
router.put("/reset", protect, async (req, res) => {
  try {
    await Progress.findOneAndUpdate(
      { user: req.user._id },
      {
        completedModules: 0,
        completedExercises: 0,
        streak: 0,
        score: 0,
        moduleProgress: [],
      },
      { new: true }
    );
    res.json({ message: "Progress reset successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error resetting progress" });
  }
});

module.exports = router;
