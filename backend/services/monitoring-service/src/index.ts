import dotenv from "dotenv";
import { io } from "socket.io-client";

dotenv.config();

// Connect internally to the API Gateway Event Bus
const gatewayBus = io(process.env.GATEWAY_URL || "ws://localhost:4000", {
  query: { type: "internal-service" },
});

gatewayBus.on("connect", () => {
  console.log("📈 Monitoring Service connected to Gateway Event Bus.");
  console.log("📡 Generating live telemetry every 2 seconds...");
});

// A function to simulate real-time metrics generation for a VM
function generateMockTelemetry(vmId: string) {
  return {
    vm_id: vmId,
    timestamp: new Date().toISOString(),
    cpu_percent: Math.floor(Math.random() * 40 + 10), // Random CPU % between 10-50
    ram_percent: Math.floor(Math.random() * 30 + 40), // Random RAM % between 40-70
    network_in_mb: Math.floor(Math.random() * 20),
    network_out_mb: Math.floor(Math.random() * 10),
  };
}

const virtualMachinesToMonitor = [
  "mock-vm-1",
  "mock-vm-2"
];

setInterval(() => {
  if (gatewayBus.connected) {
    const metricsBatch = virtualMachinesToMonitor.map(generateMockTelemetry);
    
    // Publish metrics batch directly to the pure Node.js Gateway.
    // The API Gateway will pick this up and push to the frontend.
    gatewayBus.emit("publish-telemetry", metricsBatch);
  }
}, 2000); // 2-second real-time telemetry interval
