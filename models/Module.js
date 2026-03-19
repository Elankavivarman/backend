const mongoose = require("mongoose");

const exerciseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: {
    type: String,
    enum: ["mcq", "coding", "short_answer", "drag_drop"],
    default: "mcq",
  },
  question: { type: String, required: true },
  options: [String], // for MCQ
  correctAnswer: { type: String }, // for MCQ / short_answer
  codeTemplate: { type: String }, // for coding exercises
  testCases: [{ input: String, expected: String }],
  points: { type: Number, default: 10 },
  explanation: { type: String },
});

const moduleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    content: { type: String }, // markdown/HTML body
    level: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner",
    },
    category: { type: String, default: "General" },
    duration: { type: String, default: "30 min" },
    thumbnail: { type: String },
    tags: [String],
    exercises: [exerciseSchema],
    order: { type: Number, default: 0 }, // for ordering in curriculum
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Module", moduleSchema);
