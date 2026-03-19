/**
 * Seed script — populate DB with sample modules
 * Run: node seed.js
 */
require("dotenv").config();
const mongoose = require("mongoose");
const Module = require("./models/Module");

const modules = [
  {
    title: "Resume Writing Fundamentals",
    description:
      "Learn how to craft a compelling, ATS-optimized resume that stands out.",
    level: "Beginner",
    duration: "45 min",
    category: "Career",
    tags: ["resume", "career", "ats"],
    order: 1,
    content:
      "# Resume Writing Fundamentals\n\nLearn the core principles of modern resume writing...",
    exercises: [
      {
        title: "ATS Basics",
        type: "mcq",
        question: "What does ATS stand for in the context of recruitment?",
        options: [
          "Automated Tracking System",
          "Applicant Tracking System",
          "Application Testing Software",
          "Advanced Talent Selection",
        ],
        correctAnswer: "Applicant Tracking System",
        explanation:
          "ATS (Applicant Tracking System) is software used by recruiters to filter resumes.",
        points: 10,
      },
      {
        title: "Action Verbs",
        type: "short_answer",
        question:
          "Name three strong action verbs you should use to start bullet points on a resume.",
        correctAnswer: "achieved",
        explanation:
          "Examples: Achieved, Led, Delivered, Built, Managed, Implemented, Optimized.",
        points: 10,
      },
    ],
  },
  {
    title: "JavaScript Essentials",
    description:
      "Master JavaScript fundamentals needed for modern web development.",
    level: "Beginner",
    duration: "60 min",
    category: "Programming",
    tags: ["javascript", "web", "coding"],
    order: 2,
    content: "# JavaScript Essentials\n\nFrom variables to async/await...",
    exercises: [
      {
        title: "Variable Declarations",
        type: "mcq",
        question:
          "Which keyword declares a block-scoped variable in JavaScript?",
        options: ["var", "let", "def", "dim"],
        correctAnswer: "let",
        explanation:
          "`let` and `const` are block-scoped; `var` is function-scoped.",
        points: 10,
      },
      {
        title: "Array Methods",
        type: "mcq",
        question:
          "Which array method returns a new array without modifying the original?",
        options: [".push()", ".sort()", ".map()", ".splice()"],
        correctAnswer: ".map()",
        explanation:
          ".map() creates a new array from the return values of a callback function.",
        points: 10,
      },
    ],
  },
  {
    title: "React Fundamentals",
    description:
      "Build dynamic UIs with React — components, hooks, and state management.",
    level: "Intermediate",
    duration: "90 min",
    category: "Frontend",
    tags: ["react", "frontend", "hooks"],
    order: 3,
    content: "# React Fundamentals\n\nLearn JSX, props, state, and hooks...",
    exercises: [
      {
        title: "useState Hook",
        type: "mcq",
        question: "What does the useState hook return?",
        options: [
          "A single state value",
          "An array with the state value and a setter function",
          "An object with current and previous state",
          "A promise",
        ],
        correctAnswer: "An array with the state value and a setter function",
        explanation:
          "useState returns [stateValue, setStateFunction] via array destructuring.",
        points: 10,
      },
    ],
  },
  {
    title: "Node.js & Express APIs",
    description: "Build robust REST APIs using Node.js, Express, and MongoDB.",
    level: "Intermediate",
    duration: "75 min",
    category: "Backend",
    tags: ["node", "express", "api", "mongodb"],
    order: 4,
    content:
      "# Node.js & Express APIs\n\nHTTP methods, middleware, authentication...",
    exercises: [
      {
        title: "HTTP Methods",
        type: "mcq",
        question:
          "Which HTTP method is typically used to update an existing resource?",
        options: ["GET", "POST", "PUT", "DELETE"],
        correctAnswer: "PUT",
        explanation:
          "PUT replaces the entire resource. PATCH is used for partial updates.",
        points: 10,
      },
    ],
  },
  {
    title: "Interview Preparation",
    description:
      "Crack technical and behavioral interviews with proven frameworks and practice.",
    level: "Advanced",
    duration: "60 min",
    category: "Career",
    tags: ["interview", "career", "soft-skills"],
    order: 5,
    content:
      "# Interview Preparation\n\nSTAR method, FAANG-style coding rounds...",
    exercises: [
      {
        title: "STAR Method",
        type: "mcq",
        question: "In the STAR interview framework, what does 'R' stand for?",
        options: ["Respond", "Result", "Review", "Role"],
        correctAnswer: "Result",
        explanation:
          "STAR = Situation, Task, Action, Result. Always quantify your Result.",
        points: 10,
      },
    ],
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  await Module.deleteMany({});
  console.log("Cleared existing modules");

  const created = await Module.insertMany(modules);
  console.log(`✅ Seeded ${created.length} modules`);

  await mongoose.disconnect();
  console.log("Done");
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
