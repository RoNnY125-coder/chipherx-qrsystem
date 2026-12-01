let app;
let loadError = null;

try {
  const mod = require("../dist/server");
  app = mod.default || mod;
} catch (err) {
  loadError = err;
  console.error("Failed to load dist/server:", err);
}

module.exports = (req, res) => {
  if (loadError) {
    return res.status(500).json({
      success: false,
      message: "Backend initialization failed",
      error: loadError.message,
      stack: loadError.stack,
    });
  }
  return app(req, res);
};
