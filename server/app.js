const express = require("express");
const cors = require("cors");
const { notFound, errorHandler } = require("./middleware/error");

const app = express();
const allowed = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true); // curl, Postman, server-to-server
      if (allowed.includes(origin)) return cb(null, true);
      if (
        process.env.ALLOW_VERCEL_PREVIEWS === "true" &&
        /\.vercel\.app$/.test(new URL(origin).hostname)
      ) {
        return cb(null, true);
      }
      return cb(new Error(`Origin ${origin} not allowed by CORS`));
    },
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) =>
  res.json({ name: "Study Planner API", status: "ok" }),
);
app.get("/api/health", (req, res) =>
  res.json({ status: "ok", time: new Date().toISOString() }),
);

app.use("/api/auth", require("./routes/auth"));
app.use("/api/subjects", require("./routes/subjects"));
app.use("/api/tasks", require("./routes/tasks"));
app.use("/api/sessions", require("./routes/sessions"));
app.use("/api/dashboard", require("./routes/dashboard"));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
