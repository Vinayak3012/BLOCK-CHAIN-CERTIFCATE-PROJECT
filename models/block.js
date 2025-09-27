const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const blockSchema = new Schema({
  ownerEmailId: {
    type: String,
    require: true,
  },
  docHash: {
    type: String,
    require: true,
  },
  minerVotes: [String],
  approved: {
    type: Boolean,
  },
  blockHash: {
    type: String,
    require: true,
  },
  prevHash: {
    type: String,
    require: true,
    unique: true,
  },
  TimeStamp: {
    type: Date,
    default: new Date(),
  },
  revoked: { type: Boolean, default: false },
  revokedReason: { type: String, default: null }, // e.g. "tamper detected"
  revokedAt: { type: Date, default: null },
});

const Block = mongoose.model("Block", blockSchema);

module.exports = Block;
