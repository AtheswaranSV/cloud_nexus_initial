import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { io } from "socket.io-client";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Connect internally to the API Gateway Event Bus
const gatewayBus = io(process.env.GATEWAY_URL || "ws://localhost:4000", {
  query: { type: "internal-service" },
});

gatewayBus.on("connect", () => {
  console.log("⚙️ Compute Service connected to Gateway Event Bus.");
});

// Example: provisioning a new Virtual Machine
app.post("/vms/deploy", async (req, res) => {
  const { name, region, plan } = req.body;
  
  const vmId = `vm-${Math.random().toString(36).substring(7)}`;
  
  // Publish an event indicating a VM is provisioning
  gatewayBus.emit("publish-compute-event", {
    type: "VM_PROVISIONING",
    payload: { id: vmId, name, status: "creating", region, plan }
  });

  // Simulate deployment delay: 5 seconds until Active
  setTimeout(() => {
    gatewayBus.emit("publish-compute-event", {
      type: "VM_ACTIVE",
      payload: { id: vmId, name, status: "running", region, plan }
    });
  }, 5000);

  res.status(202).json({ message: "Deployment started", vmId });
});

app.get("/", (req, res) => {
  res.json({ message: "CloudWeaver Compute Microservice is currently active.", status: "ok" });
});

app.get("/health", (req, res) => {
  res.json({ status: "Compute service is healthy" });
});

const PORT = parseInt(process.env.PORT || "4001");
app.listen(PORT, () => {
  console.log(`💻 Compute Service listening on HTTP port ${PORT}`);
});
