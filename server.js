
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 10000;

// Serve the website files from the project folder.
app.use(express.static(__dirname));

// Health check for Render.
app.get("/health", (req, res) => {
  res.status(200).send("Dinky is running!");
});

// Send the homepage.
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Start the server.
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Dinky is running on port ${PORT}`);
});
