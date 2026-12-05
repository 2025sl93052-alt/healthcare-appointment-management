// ---------------------------------------------------------------------------
// RabbitMQ PRODUCER for the Appointment Service.
//
// After an appointment is booked, we publish an "AppointmentBooked" event to a
// message queue and move on -- we do NOT wait for anyone to process it. The
// Notification Service consumes it later. This is the ASYNCHRONOUS interaction:
// it keeps the two services decoupled, so Notification being down never blocks
// a booking (the event just waits in the queue).
// ---------------------------------------------------------------------------

const amqp = require("amqplib");

const RABBITMQ_URL =
  process.env.RABBITMQ_URL || "amqp://guest:guest@localhost:5672";
const QUEUE = "appointment_events";

let channel = null;

// Connect to RabbitMQ with retries (the broker may start after this service).
async function connectQueue(retries = 10, delayMs = 3000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const connection = await amqp.connect(RABBITMQ_URL);
      channel = await connection.createChannel();
      // durable queue = survives broker restart; messages persist on disk.
      await channel.assertQueue(QUEUE, { durable: true });
      console.log("Connected to RabbitMQ (publisher)");
      return;
    } catch (err) {
      console.log(
        `RabbitMQ not ready (attempt ${attempt}/${retries}): ${err.message}`
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  console.error("Could not connect to RabbitMQ -- events will not be published");
}

// Publish an event. "persistent: true" tells RabbitMQ to keep the message on
// disk so it isn't lost if the broker restarts before it's consumed.
function publishAppointmentBooked(event) {
  if (!channel) {
    console.log("No RabbitMQ channel -- skipping publish");
    return;
  }
  channel.sendToQueue(QUEUE, Buffer.from(JSON.stringify(event)), {
    persistent: true,
  });
  console.log("Published AppointmentBooked event:", event);
}

module.exports = { connectQueue, publishAppointmentBooked, isQueueConnected: () => channel !== null };
