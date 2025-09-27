const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const certTempSchema = new Schema({
  docHash: {
    type: String,
    require: true,
  },
  ownerId: {
    type: String,
    require: true,
  },
  uploaderId: {
    type: String,
    require: true,
  },
  minerVotes: { approve: [String], reject: [String] },
  TimeStamp: {
    type: Date,
    default: new Date(),
  },
});

const CertTemp = mongoose.model("CertTemp", certTempSchema);

module.exports = CertTemp;
