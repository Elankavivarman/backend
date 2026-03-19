const express = require("express");
const router = express.Router();
const { body, validationResult } = require("express-validator");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Progress = require("../models/Progress");
const Module = require("../models/Module");

// Helper: generate JWT
const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  });

// Helper: send token response
const sendToken = (user, statusCode, res) => {
  const token = signToken(user._id);
  res.status(statusCode).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
};

// ── POST /api/auth/register ──
router.post(
  "/register",
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("email")
      .isEmail()
      .withMessage("Valid email required")
      .normalizeEmail(),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res
        .status(400)
        .json({ success: false, message: errors.array()[0].msg });

    try {
      const { name, email, password, role } = req.body;

      const existing = await User.findOne({ email });
      if (existing)
        return res
          .status(409)
          .json({ success: false, message: "Email already registered" });

      const user = await User.create({ name, email, password, role });

      // Bootstrap progress record
      const totalModules = await Module.countDocuments({ isPublished: true });
      const totalExercises = await Module.aggregate([
        { $match: { isPublished: true } },
        { $project: { count: { $size: "$exercises" } } },
        { $group: { _id: null, total: { $sum: "$count" } } },
      ]);
      await Progress.create({
        user: user._id,
        totalModules,
        totalExercises: totalExercises[0]?.total || 0,
      });

      sendToken(user, 201, res);
    } catch (err) {
      console.error(err);
      res
        .status(500)
        .json({ success: false, message: "Server error during registration" });
    }
  }
);

// ── POST /api/auth/login ──
router.post(
  "/login",
  [
    body("email")
      .isEmail()
      .withMessage("Valid email required")
      .normalizeEmail(),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res
        .status(400)
        .json({ success: false, message: errors.array()[0].msg });

    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email }).select("+password");

      if (!user || !(await user.matchPassword(password)))
        return res
          .status(401)
          .json({ success: false, message: "Invalid email or password" });

      if (!user.isActive)
        return res
          .status(403)
          .json({ success: false, message: "Account is deactivated" });

      user.lastLogin = new Date();
      await user.save({ validateBeforeSave: false });

      // Update streak
      const progress = await Progress.findOne({ user: user._id });
      if (progress) {
        const now = new Date();
        const last = progress.lastActiveDate;
        const dayDiff = last
          ? Math.floor((now - last) / (1000 * 60 * 60 * 24))
          : null;
        if (dayDiff === 1) progress.streak += 1;
        else if (dayDiff > 1) progress.streak = 1;
        else if (dayDiff === 0) {
          /* same day — no change */
        } else progress.streak = 1;
        progress.lastActiveDate = now;
        await progress.save();
      }

      sendToken(user, 200, res);
    } catch (err) {
      console.error(err);
      res
        .status(500)
        .json({ success: false, message: "Server error during login" });
    }
  }
);

// ── GET /api/auth/me ──
const { protect } = require("../middleware/auth");
router.get("/me", protect, (req, res) => {
  res.json({ success: true, user: req.user });
});

module.exports = router;
