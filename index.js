import dotenv from "dotenv";
dotenv.config();

import amqplib from "amqplib";
import { sendApplicationNotification } from "./src/rabbitmq/mail-handler.js";

const QUEUE_NAME = "application_notifications";

const start = async () => {
  const connection = await amqplib.connect(
    process.env.RABBITMQ_URL || "amqp://localhost",
  );
  const channel = await connection.createChannel();

  await channel.assertQueue(QUEUE_NAME, { durable: true });

  channel.prefetch(1);

  console.log(`[consumer] Listening on queue: ${QUEUE_NAME}`);

  channel.consume(QUEUE_NAME, async (msg) => {
    if (!msg) return;

    let payload;

    try {
      payload = JSON.parse(msg.content.toString());
      console.log("[consumer] Message received:", payload);

      await sendApplicationNotification(payload);

      channel.ack(msg);
      console.log("[consumer] Message acknowledged");
    } catch (err) {
      console.error("[consumer] Failed to process message:", err.message);

      channel.nack(msg, false, false);
    }
  });

  process.on("SIGINT", async () => {
    console.log("[consumer] Shutting down...");
    await channel.close();
    await connection.close();
    process.exit(0);
  });
};

start().catch((err) => {
  console.error("[consumer] Failed to start:", err.message);
  process.exit(1);
});
