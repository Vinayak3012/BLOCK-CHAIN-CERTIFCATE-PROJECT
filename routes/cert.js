const express = require("express");
const router = express.Router();
const { verifyUser, isMiner } = require("../middleware");
const multer = require("multer");
const crypto = require("crypto");
const CertTemp = require("../models/certTemp");
const Block = require("../models/block");
const User = require("../models/user");

// keep file in memory (not disk)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.get("/issue", verifyUser, isMiner, (req, res) => {
  res.render("certificate/issueForm.ejs");
});

router.post(
  "/issue",
  verifyUser,
  isMiner,
  upload.single("document"),
  async (req, res) => {
    try {
      const ownerId = req.body.ownerId;
      const fileBuffer = req.file.buffer;
      const docHash = crypto
        .createHash("sha256")
        .update(fileBuffer)
        .digest("hex");
      let pendingCert = {
        ownerId: ownerId,
        docHash: docHash,
        uploaderId: req.user.id,
      };

      let certTemp = new CertTemp(pendingCert);
      certTemp.minerVotes.approve.push(req.user.username);
      await certTemp.save();
      req.flash("success", "Certificate Issued Successfully!");
      return res.redirect("/cert/issue");
    } catch (e) {
      console.log("err", e);
    }
  }
);

router.get("/approvals", verifyUser, isMiner, async (req, res) => {
  let all_certs = await CertTemp.find();
  const certs = all_certs.filter((el) => {
    let present = false;
    present =
      el.minerVotes.approve.includes(req.user.username) ||
      el.minerVotes.reject.includes(req.user.username);
    return !present;
  });
  res.render("certificate/approvalsList", { certs });
});

router.get("/approvals/accept/:id", verifyUser, isMiner, async (req, res) => {
  let certTemp = await CertTemp.findById(req.params.id);

  //add approval vote
  certTemp.minerVotes.approve.push(req.user.username);

  const a_votes = certTemp.minerVotes.approve.length;
  const r_votes = certTemp.minerVotes.reject.length;
  const total_votes = a_votes + r_votes;

  const users = await User.find({ role: "miner" });
  const total_miners = users.length;

  const required_votes = Math.round(total_miners / 2);

  if (total_miners === total_votes) {
    if (a_votes >= required_votes) {
      const lastBlock = await Block.findOne().sort({ _id: -1 });
      const prevHash = lastBlock ? lastBlock.blockHash : "GENESIS";
      const combine =
        certTemp.docHash +
        prevHash +
        certTemp.TimeStamp +
        JSON.stringify(certTemp.minerVotes.approve);
      const blockHash = crypto
        .createHash("sha256")
        .update(combine)
        .digest("hex");
      let certificate = {
        ownerEmailId: certTemp.ownerId,
        docHash: certTemp.docHash,
        minerVotes: certTemp.minerVotes.approve,
        approved: true,
        blockHash: blockHash,
        prevHash: prevHash,
      };
      const new_certificate = new Block(certificate);

      //save
      await new_certificate.save();
      //delete
      await CertTemp.findByIdAndDelete(certTemp._id);
    }
    if (r_votes >= required_votes) {
      await CertTemp.findByIdAndDelete(certTemp._id);
    }
  }
  //prepare for block
  else {
    await certTemp.save();
  }
  req.flash("success", "Certificate Accepted Successfully!");
  return res.redirect("/cert/approvals");
});

router.get("/approvals/reject/:id", verifyUser, isMiner, async (req, res) => {
  let certTemp = await CertTemp.findById(req.params.id);

  //add approval vote
  certTemp.minerVotes.reject.push(req.user.username);

  const a_votes = certTemp.minerVotes.approve.length;
  const r_votes = certTemp.minerVotes.reject.length;
  const total_votes = a_votes + r_votes;

  const users = await User.find({ role: "miner" });
  const total_miners = users.length;

  const required_votes = Math.round(total_miners / 2);

  if (total_miners === total_votes) {
    if (r_votes >= required_votes) {
      await CertTemp.findByIdAndDelete(certTemp._id);
    }
    if (a_votes >= required_votes) {
      const lastBlock = await Block.findOne().sort({ _id: -1 });
      const prevHash = lastBlock ? lastBlock.blockHash : "GENESIS";
      const combine =
        certTemp.docHash +
        prevHash +
        certTemp.TimeStamp +
        JSON.stringify(certTemp.minerVotes.approve);
      const blockHash = crypto
        .createHash("sha256")
        .update(combine)
        .digest("hex");
      let certificate = {
        ownerEmailId: certTemp.ownerId,
        docHash: certTemp.docHash,
        minerVotes: certTemp.minerVotes.approve,
        approved: true,
        blockHash: blockHash,
        prevHash: prevHash,
      };
      const new_certificate = new Block(certificate);
      await new_certificate.save();
      await CertTemp.findByIdAndDelete(certTemp._id);
    }
  } else {
    await certTemp.save();
  }
  req.flash("success", "Certificate Rejected Successfully!");
  return res.redirect("/cert/approvals");
});

//verification  everyone can access
router.get("/verify", (req, res) => {
  res.render("certificate/verifyForm.ejs");
});

router.post("/verify", upload.single("document"), async (req, res) => {
  const file = req.file.buffer;
  const currentHash = crypto.createHash("sha256").update(file).digest("hex");
  let blocks = await Block.findOne({
    $and: [{ docHash: currentHash }, { revoked: false }],
  });
  let data = false;
  if (blocks) {
    data = true;
    // console.log("certificate is trusted!");
  } else {
    // console.log("certificate is not trusted!");
  }
  return res.render("certificate/getInfo.ejs", { blocks, data });
});
module.exports = router;
