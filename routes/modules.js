const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const Module = require("../models/Module");
const Progress = require("../models/Progress");

// ── GET /api/modules  — list all published modules with user's progress ──
router.get("/", protect, async (req, res) => {
  try {
    const modules = await Module.find({ isPublished: true }).sort("order");
    const progress = await Progress.findOne({ user: req.user._id });

    const enriched = modules.map((m) => {
      const mp = progress?.moduleProgress?.find(
        (p) => p.module.toString() === m._id.toString()
      );
      return {
        _id: m._id,
        title: m.title,
        description: m.description,
        level: m.level,
        duration: m.duration,
        category: m.category,
        tags: m.tags,
        exercises: m.exercises,
        progress: mp?.percent || 0,
      };
    });

    res.json(enriched);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching modules" });
  }
});

// ── GET /api/modules/:id  — single module with full content ──
router.get("/:id", protect, async (req, res) => {
  try {
    const module = await Module.findById(req.params.id);
    if (!module) return res.status(404).json({ message: "Module not found" });
    res.json(module);
  } catch (err) {
    res.status(500).json({ message: "Error fetching module" });
  }
});

// ── POST /api/modules/:id/start  — mark module as started ──
router.post("/:id/start", protect, async (req, res) => {
  try {
    const module = await Module.findById(req.params.id);
    if (!module) return res.status(404).json({ message: "Module not found" });

    let progress = await Progress.findOne({ user: req.user._id });
    if (!progress) progress = await Progress.create({ user: req.user._id });

    const already = progress.moduleProgress.find(
      (p) => p.module.toString() === module._id.toString()
    );
    if (!already) {
      progress.moduleProgress.push({
        module: module._id,
        title: module.title,
        percent: 0,
      });
      await progress.save();
    }
    res.json({ message: "Module started", progress });
  } catch (err) {
    res.status(500).json({ message: "Error starting module" });
  }
});

// ── POST /api/modules/:id/exercise/:exerciseId/submit  — submit an exercise answer ──
router.post("/:id/exercise/:exerciseId/submit", protect, async (req, res) => {
  try {
    const { answer } = req.body;
    const module = await Module.findById(req.params.id);
    if (!module) return res.status(404).json({ message: "Module not found" });

    const exercise = module.exercises.id(req.params.exerciseId);
    if (!exercise)
      return res.status(404).json({ message: "Exercise not found" });

    const correct = exercise.correctAnswer === answer;
    const feedback = correct
      ? "✅ Correct! " + (exercise.explanation || "")
      : "❌ Incorrect. " +
        (exercise.explanation ||
          `The correct answer is: ${exercise.correctAnswer}`);

    // Update progress
    let progress = await Progress.findOne({ user: req.user._id });
    if (!progress) progress = await Progress.create({ user: req.user._id });

    let mp = progress.moduleProgress.find(
      (p) => p.module.toString() === module._id.toString()
    );
    if (!mp) {
      progress.moduleProgress.push({
        module: module._id,
        title: module.title,
        percent: 0,
        completedExercises: [],
      });
      mp = progress.moduleProgress[progress.moduleProgress.length - 1];
    }

    if (!mp.completedExercises.includes(exercise._id)) {
      mp.completedExercises.push(exercise._id);
      progress.completedExercises += 1;
    }

    // Recalculate percent for this module
    mp.percent = Math.round(
      (mp.completedExercises.length / module.exercises.length) * 100
    );
    if (mp.percent === 100) mp.completedAt = new Date();

    progress.recalculate();
    await progress.save();

    res.json({
      correct,
      feedback,
      points: correct ? exercise.points : 0,
      newPercent: mp.percent,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error submitting exercise" });
  }
});

// ── ADMIN: POST /api/modules  — create a module (no admin guard for now) ──
router.post("/", protect, async (req, res) => {
  try {
    const module = await Module.create(req.body);
    res.status(201).json(module);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
