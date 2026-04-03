import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const server = http.createServer(app);

// Enable CORS for frontend
app.use(cors({ origin: "*" }));

// Initialize Socket.io (Acts as the real-time Gateway for both frontend AND internal microservices)
const io = new Server(server, {
  cors: { origin: "*" }
});

console.log("🚀 Pure Node.js API Gateway initialized...");

io.on("connection", (socket) => {
  // Determine if it's an internal microservice or an external client
  const clientType = socket.handshake.query.type;
  
  if (clientType === "internal-service") {
    console.log(`🔌 Internal Microservice connected: ${socket.id}`);
    
    // Listen for telemetry events from monitoring-service
    socket.on("publish-telemetry", (metricsData) => {
      // Broadcast metrics to any connected FRONTEND clients
      io.emit("telemetry:update", metricsData);
    });

    // Listen for compute events from compute-service
    socket.on("publish-compute-event", (eventData) => {
      io.emit("compute:event", eventData);
      console.log(`📢 Broadcasted backend event:`, eventData.type);
    });

  } else {
    // This is a frontend React client
    console.log(`⚡ Frontend Client connected: ${socket.id}`);
  }
  
  socket.on("disconnect", () => {
    if (clientType === "internal-service") console.log(`❌ Microservice disconnected: ${socket.id}`);
    else console.log(`❌ Frontend disconnected: ${socket.id}`);
  });
});

app.get("/", (req, res) => {
  res.json({ message: "CloudWeaver API Gateway & Messaging Bus is currently active.", status: "ok" });
});

app.get("/health", (req, res) => {
  res.json({ status: "Gateway and Node.js Event Bus is running", services: ["compute", "monitoring"] });
});

// Start Gateway
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`🌐 API Gateway & Internal Event Bus listening on port ${PORT}`);
});
