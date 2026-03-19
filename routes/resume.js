const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { protect } = require("../middleware/auth");

// ─── Multer setup ───
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, "../uploads");
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `${req.user._id}-${Date.now()}${path.extname(file.originalname)}`);
  },
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = [".pdf", ".doc", ".docx"];
    if (!allowed.includes(path.extname(file.originalname).toLowerCase())) {
      return cb(new Error("Only PDF, DOC, DOCX files are allowed"));
    }
    cb(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

// ─── Extract text from uploaded file ───
async function extractText(filePath, ext) {
  try {
    if (ext === ".pdf") {
      const pdfParse = require("pdf-parse");
      const buffer = fs.readFileSync(filePath);
      const data = await pdfParse(buffer);
      return data.text;
    } else {
      const mammoth = require("mammoth");
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value;
    }
  } catch {
    return "";
  }
}

// ─── Rule-based resume scorer ───
function analyzeResume(text) {
  const lower = text.toLowerCase();

  // Score components
  let score = 40; // base
  const strengths = [];
  const improvements = [];

  const checks = [
    {
      regex: /\b(experience|work history|employment)\b/,
      points: 10,
      strength: "Work experience section present",
      improvement: "Add a clear Work Experience section",
    },
    {
      regex: /\b(education|degree|university|college|bachelor|master|phd)\b/,
      points: 8,
      strength: "Education section found",
      improvement: "Include an Education section",
    },
    {
      regex: /\b(skills|technologies|tools|proficient|expertise)\b/,
      points: 8,
      strength: "Skills section detected",
      improvement: "Add a dedicated Skills section",
    },
    {
      regex: /\b(project|projects|portfolio|built|developed|created)\b/,
      points: 7,
      strength: "Projects/portfolio mentioned",
      improvement: "Add project descriptions with impact",
    },
    {
      regex: /\b(achieved|improved|increased|reduced|led|managed|delivered)\b/,
      points: 7,
      strength: "Action verbs used effectively",
      improvement: "Use strong action verbs (achieved, led, delivered)",
    },
    {
      regex: /\d+%|\$[\d,]+|[\d,]+ users|[\d,]+ customers/,
      points: 8,
      strength: "Quantified achievements found",
      improvement: "Add metrics and numbers to achievements",
    },
    {
      regex: /github|linkedin|portfolio|website/,
      points: 4,
      strength: "Online presence/links included",
      improvement: "Add GitHub or LinkedIn profile link",
    },
    {
      regex: /(summary|objective|profile)/,
      points: 4,
      strength: "Professional summary present",
      improvement: "Add a professional summary",
    },
    {
      regex: /\b(certification|certified|aws|google cloud|azure|pmp|scrum)\b/,
      points: 4,
      strength: "Certifications noted",
      improvement: "Add relevant certifications",
    },
  ];

  checks.forEach(({ regex, points, strength, improvement }) => {
    if (regex.test(lower)) {
      score += points;
      strengths.push(strength);
    } else {
      improvements.push(improvement);
    }
  });

  score = Math.min(score, 100);

  // ATS score (slightly different from overall)
  const atsScore = Math.min(
    Math.round(score * 0.9 + (text.length > 400 ? 10 : 0)),
    100
  );

  // Missing keyword suggestions based on common tech roles
  const techKeywords = [
    "agile",
    "scrum",
    "api",
    "rest",
    "sql",
    "python",
    "javascript",
    "react",
    "node",
    "docker",
    "kubernetes",
    "ci/cd",
    "git",
    "cloud",
  ];
  const missingKeywords = techKeywords
    .filter((k) => !lower.includes(k))
    .slice(0, 8);

  return {
    score,
    atsScore,
    strengths,
    improvements,
    keywords: missingKeywords,
  };
}

// ── POST /api/resume/analyze ──
router.post("/analyze", protect, upload.single("resume"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });

  const ext = path.extname(req.file.originalname).toLowerCase();
  const text = await extractText(req.file.path, ext);

  // Clean up uploaded file
  fs.unlink(req.file.path, () => {});

  if (!text || text.trim().length < 50)
    return res
      .status(422)
      .json({
        message:
          "Could not extract text. Ensure the file is not scanned/image-only.",
      });

  const analysis = analyzeResume(text);
  res.json({ success: true, ...analysis });
});

// ── POST /api/resume/generate ──
router.post("/generate", protect, async (req, res) => {
  const { summary, skills, experience, education } = req.body;
  const user = req.user;

  if (!summary && !skills && !experience && !education)
    return res
      .status(400)
      .json({ message: "Provide at least one field to generate a resume." });

  const resume = buildResume({
    name: user.name,
    email: user.email,
    summary,
    skills,
    experience,
    education,
  });
  res.json({ success: true, resume });
});

function buildResume({ name, email, summary, skills, experience, education }) {
  const lines = [];
  const sep = "─".repeat(60);

  lines.push(name?.toUpperCase() || "YOUR NAME");
  lines.push(email || "your.email@example.com");
  lines.push(sep);

  if (summary) {
    lines.push("\nPROFESSIONAL SUMMARY");
    lines.push(sep);
    lines.push(summary.trim());
  }

  if (skills) {
    lines.push("\nCORE SKILLS");
    lines.push(sep);
    const skillList = skills
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    // Group into columns of 3
    for (let i = 0; i < skillList.length; i += 3) {
      lines.push(
        skillList
          .slice(i, i + 3)
          .map((s) => `• ${s}`)
          .join("   ")
      );
    }
  }

  if (experience) {
    lines.push("\nWORK EXPERIENCE");
    lines.push(sep);
    lines.push(experience.trim());
  }

  if (education) {
    lines.push("\nEDUCATION");
    lines.push(sep);
    lines.push(education.trim());
  }

  lines.push("\n" + sep);
  lines.push("Generated by AI Mentor  •  Review before sending");

  return lines.join("\n");
}

module.exports = router;
