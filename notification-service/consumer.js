// ---------------------------------------------------------------------------
// RabbitMQ CONSUMER for the Notification Service.
//
// This listens on the same "appointment_events" queue that the Appointment
// Service publishes to. For each event it receives, it writes a notification
// row (pretending to "send" a confirmation message).
//
// Because this is asynchronous: if this service is stopped, events simply pile
// up in the queue and get processed when it comes back -- nothing is lost.
// That is what you demonstrate for the message-queue component.
// ---------------------------------------------------------------------------

const amqp = require("amqplib");
const { pool } = require("./db");

const RABBITMQ_URL =
  process.env.RABBITMQ_URL || "amqp://guest:guest@localhost:5672";
const QUEUE = "appointment_events";

let consumerReady = false;

function isConsumerReady() {
  return consumerReady;
}

async function startConsumer(retries = 10, delayMs = 3000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const connection = await amqp.connect(RABBITMQ_URL);
      const channel = await connection.createChannel();
      await channel.assertQueue(QUEUE, { durable: true });
      // Only hand us one message at a time until we acknowledge it.
      channel.prefetch(1);
      console.log("Connected to RabbitMQ (consumer); waiting for events...");
      consumerReady = true;

      channel.consume(QUEUE, async (msg) => {
        if (!msg) return;
        try {
          const event = JSON.parse(msg.content.toString());
          const message = `Dear ${event.patient_name}, your appointment with ${event.doctor} on ${event.appointment_date} is confirmed.`;

          await pool.query(
            "INSERT INTO notifications (appointment_id, patient_id, doctor_id, message) VALUES ($1, $2, $3, $4)",
            [event.appointment_id, event.patient_id || null, event.doctor_id || null, message]
          );

          console.log(
            "Notification created for appointment",
            event.appointment_id
          );
          channel.ack(msg); // tell RabbitMQ we handled it -> remove from queue
        } catch (err) {
          console.error("Failed to process event:", err.message);
          // Discard a bad message so it doesn't block the queue forever.
          channel.nack(msg, false, false);
        }
      });
      return;
    } catch (err) {
      console.log(
        `RabbitMQ not ready (attempt ${attempt}/${retries}): ${err.message}`
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  console.error("Could not connect to RabbitMQ -- consumer not started");
}

module.exports = { startConsumer, isConsumerReady };
