const mongoose = require("mongoose");

const moduleProgressSchema = new mongoose.Schema({
  module: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Module",
    required: true,
  },
  title: { type: String },
  percent: { type: Number, default: 0, min: 0, max: 100 },
  completedExercises: [{ type: mongoose.Schema.Types.ObjectId }],
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date },
});

const progressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    completedModules: { type: Number, default: 0 },
    totalModules: { type: Number, default: 0 },
    completedExercises: { type: Number, default: 0 },
    totalExercises: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    lastActiveDate: { type: Date },
    score: { type: Number, default: 0, min: 0, max: 100 },
    moduleProgress: [moduleProgressSchema],
  },
  { timestamps: true }
);

// Auto-compute score from module percentages
progressSchema.methods.recalculate = function () {
  if (this.moduleProgress.length === 0) {
    this.score = 0;
    return;
  }
  const avg =
    this.moduleProgress.reduce((s, m) => s + m.percent, 0) /
    this.moduleProgress.length;
  this.score = Math.round(avg);
  this.completedModules = this.moduleProgress.filter(
    (m) => m.percent === 100
  ).length;
};

module.exports = mongoose.model("Progress", progressSchema);
