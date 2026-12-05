// gRPC server for Patient Service.
// Runs on port 50051 alongside the REST server (port 3001).
// Appointment Service uses this for fast, typed patient lookups.

const grpc = require("@grpc/grpc-js");
const protoLoader = require("@grpc/proto-loader");
const path = require("path");
const { pool } = require("./db");

const PROTO_PATH = path.join(__dirname, "protos", "patient.proto");

const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const proto = grpc.loadPackageDefinition(packageDef).patient;

async function GetPatient(call, callback) {
  try {
    const id = parseInt(call.request.id, 10);
    const { rows } = await pool.query(
      "SELECT id, name, age, gender, phone FROM patients WHERE id = $1",
      [id]
    );
    if (rows.length === 0) {
      return callback({
        code: grpc.status.NOT_FOUND,
        message: `Patient ${id} not found`,
      });
    }
    const p = rows[0];
    callback(null, {
      id: p.id,
      name: p.name,
      age: p.age || 0,
      gender: p.gender || "",
      phone: p.phone || "",
    });
  } catch (err) {
    callback({ code: grpc.status.INTERNAL, message: err.message });
  }
}

function startGrpcServer() {
  const server = new grpc.Server();
  server.addService(proto.PatientService.service, { GetPatient });

  const port = process.env.GRPC_PORT || 50051;
  server.bindAsync(
    `0.0.0.0:${port}`,
    grpc.ServerCredentials.createInsecure(),
    (err, boundPort) => {
      if (err) {
        console.error("gRPC server failed to bind:", err.message);
        return;
      }
      console.log(`Patient gRPC server listening on port ${boundPort}`);
    }
  );
  return server;
}

module.exports = { startGrpcServer };
