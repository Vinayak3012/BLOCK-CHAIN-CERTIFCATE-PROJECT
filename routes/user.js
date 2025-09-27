const express = require("express");
const router = express.Router();

require("dotenv").config();
const User = require("../models/user");
const bcryptjs = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { verifyUser } = require("../middleware");

//secret key for jwt
const secretKey = process.env.SECRET_KEY_AUTH;

router.get("/signup", (req, res) => {
  res.render("users/signup.ejs");
});

router.post("/signup", async (req, res) => {
  let { username, email, password } = req.body;

  if (username.length < 8) {
    req.flash("error", "Username at least has 8 character");
    return res.redirect("/signup");
  }

  if (password.length < 8) {
    req.flash("error", "Password at least has character or numbers");
    return res.redirect("/signup");
  }
  const hash = await bcryptjs.hash(password, 10);
  let user = new User({
    username: username,
    email: email,
    password: hash,
    role: "user",
  });
  await user.save();
  req.flash("success", "SignUp Successful");
  return res.redirect("/login");
});

router.get("/login", (req, res) => {
  res.render("users/login.ejs");
});

router.post("/login", async (req, res) => {
  let { username, password } = req.body;
  const user = await User.findOne({ username: username });
  if (!user) {
    req.flash("error", "Username or Password is Invalid");
    return res.redirect("/login");
  }
  const isMatch = await bcryptjs.compare(password, user.password);
  if (isMatch) {
    //jwt.sign(payload,secretkey,expires_in
    const token = jwt.sign(
      {
        id: user._id,
        username: user.username,
        role: user.role,
      },
      secretKey,
      { expiresIn: "1h" }
    );
    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: true,
      maxAge: 3600000,
    });
    return res.redirect("/cert/verify");
  } else {
    req.flash("error", "Username or Password is Invalid");
    return res.redirect("/login");
  }
});

router.get("/logout",verifyUser, (req, res) => {
  res.clearCookie("auth_token", {
    httpOnly: true,
    secure: true,
    sameSite: "Strict",
  });
  req.flash("success", "You are logout successfully!");
  return res.redirect("/login");
});

module.exports = router;
