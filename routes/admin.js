const express = require("express");
const router = express.Router();
const User = require("../models/user");
const Block = require("../models/block");
const crypto = require("crypto");
const { verifyUser, isAdmin } = require("../middleware");

router.get("/users", verifyUser, isAdmin, async (req, res) => {
  const users = await User.find({ role: "user" });
  const miners = await User.find({ role: "miner" });
  res.render("admin/users.ejs", { users, miners });
});

router.get("/miner/:id", verifyUser, isAdmin, async (req, res) => {
  let user = await User.findById(req.params.id);
  if (user) {
    user.role = "miner";
  }
  await user.save();
  res.redirect("/admin/users");
});

router.get("/scanblocks", async (req, res) => {
  const blocks = await Block.find().sort({ _id: 1 }).cursor(); // oldest → newest
  let infected_blocks = [];
  for (let i = 1; i < blocks.length; i++) {
    const previousBlock = blocks[i - 1];
    const combine =
      previousBlock.docHash +
      previousBlock.prevHash +
      previousBlock.TimeStamp +
      JSON.stringify(previousBlock.minerVotes);
    const computed_prevBlockHash = crypto
      .createHash("sha256")
      .update(combine)
      .digest("hex");

    //check current block hash
    // if (computed_prevBlockHash != previousBlock.blockHash) {
    //   isHackBlock = true;
    //   infected_blocks.push(blocks[i - 1]);
    //   console.log(i-1, "block is effected");
    // }

    //check block with previous hash of another block
    if (computed_prevBlockHash != blocks[i].prevHash) {
      infected_blocks.push({
        index: i - 1,
        reason: "Chain broken: prevHash mismatch",
        previousBlock,
      });
      // console.log(i - 1, "block chain is effected");
    }
  }

  infected_blocks = infected_blocks.filter((el) => {
    return el.previousBlock.revoked === false;
  });

  const revoked_block = await Block.find({ revoked: true }).sort({
    TimeStamp: 1,
  });

  res.render("block/revokedblocks", { infected_blocks, revoked_block });
});

router.get("/block/revoke/:id", async (req, res) => {
  let block = await Block.findById(req.params.id);
  if (block) {
    block.revoked = true;
    block.revokedAt = new Date();
    block.revokedReason = "Chain broken: prevHash mismatch";
    await block.save();
  }
  res.redirect("/admin/scanblocks");
});

module.exports = router;
