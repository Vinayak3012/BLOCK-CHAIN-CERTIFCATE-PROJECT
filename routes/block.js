const express = require("express");
const Block = require("../models/block");
const { verifyUser } = require("../middleware");
const router = express.Router();
const User = require("../models/user");

// everyone can access
router.get("/explorer", async (req, res) => {
  const blocks = await Block.find();
  res.render("block/explorer", { blocks });
});

router.get("/my-cert", verifyUser, async (req, res) => {
  const user = await User.findById(req.user.id);
  const blocks = await Block.find({ ownerEmailId: user.email });
  res.render("block/myCert.ejs", { blocks });
});

module.exports = router;
