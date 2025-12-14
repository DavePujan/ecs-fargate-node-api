const express = require("express");
const os = require("os");

const app = express();
const PORT = process.env.PORT || 8080;
const startedAt = new Date();

/**
 * Root endpoint
 * Public-facing API
 */
app.get("/", (req, res) => {
    res.json({
        message: "Hello from AWS Fargate!",
        status: "running",
        service: "fargate-node-api",
        environment: process.env.NODE_ENV || "production",
        container: {
            hostname: os.hostname(),
            platform: os.platform(),
            architecture: os.arch()
        },
        uptime_seconds: Math.floor(process.uptime()),
        started_at: startedAt.toISOString(),
        timestamp: new Date().toISOString()
    });
});

/**
 * Health check endpoint
 * Used by ALB / ECS
 */
app.get("/health", (req, res) => {
    res.status(200).send("OK");
});

/**
 * Catch-all route
 */
app.use((req, res) => {
    res.status(404).json({
        error: "Route not found",
        available_endpoints: ["/", "/health"]
    });
});

/**
 * Start server
 */
app.listen(PORT, () => {
    console.log(`
        
Fargate Node API is live!
Port: ${PORT}
Host: ${os.hostname()}
Started: ${startedAt.toISOString()}

`);
});

app.listen(8080, () => {
  console.log("Server running on port 8080");
});
