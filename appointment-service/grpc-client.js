// gRPC client for calling Patient Service.
// Appointment Service uses this instead of REST for patient lookups —
// gRPC gives strongly-typed, low-latency synchronous calls.

const grpc = require("@grpc/grpc-js");
const protoLoader = require("@grpc/proto-loader");
const path = require("path");

const PROTO_PATH = path.join(__dirname, "protos", "patient.proto");

const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const proto = grpc.loadPackageDefinition(packageDef).patient;

const PATIENT_GRPC_URL =
  process.env.PATIENT_GRPC_URL || "localhost:50051";

// Single long-lived client — gRPC manages the connection pool internally.
const client = new proto.PatientService(
  PATIENT_GRPC_URL,
  grpc.credentials.createInsecure()
);

function getPatientById(id) {
  return new Promise((resolve, reject) => {
    client.GetPatient({ id: parseInt(id, 10) }, (err, response) => {
      if (err) return reject(err);
      resolve(response);
    });
  });
}

module.exports = { getPatientById };
