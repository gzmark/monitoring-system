const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
//const path = require("path");

const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const regionRoutes = require("./routes/region.routes");
const deviceRoutes = require("./routes/device.routes");
const readingsRoutes = require("./routes/readings.routes");
const alertsRoutes = require("./routes/alerts.routes");

function createApp() {
  const app = express();

  app.use(cors({ origin: "*" }));
  /*
  app.use(
    cors({
      origin: "http://localhost:5173",
      credentials: true,
    }),
  );
  */
  app.use(helmet({crossOriginResourcePolicy: { policy: "cross-origin" },}));
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan("dev"));

  //app.use('/uploads', express.static(path.join(__dirname, "../uploads")));

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.use("/auth", authRoutes);
  app.use("/users", userRoutes);
  app.use("/regions", regionRoutes);
  app.use("/devices", deviceRoutes);
  app.use("/readings", readingsRoutes);
  app.use("/alerts", alertsRoutes);

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    // Surface useful MySQL errors without leaking everything
    const code = err?.code ? String(err.code) : null;
    if (code === "ER_DUP_ENTRY") return res.status(409).json({ message: "Duplicate entry" });
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  });

  return app;
}

module.exports = { createApp };

