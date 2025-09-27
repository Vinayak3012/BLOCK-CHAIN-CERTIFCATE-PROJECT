require("dotenv").config;
const jwt = require("jsonwebtoken");
//secret key for jwt
const secretKey = process.env.SECRET_KEY_AUTH;
const ExpressError = require("./ExpressError.js");

module.exports.verifyUser = (req, res, next) => {
  const token = req.cookies.auth_token;
  if (!token) {
    req.flash("error", "You have to login to access");
    return res.redirect("/login");
  }
  jwt.verify(token, secretKey, (error, user) => {
    if (error) {
      res.send("token error", error);
    }
    req.user = user;
    next();
  });
};

module.exports.isMiner = (req, res, next) => {
  if (req.user.role == "miner") {
    next();
  } else {
    next(new ExpressError(401, "Your are not Authorized to access this page"));
  }
};

module.exports.isAdmin = (req, res, next) => {
  if (req.user.role == "admin") {
    next();
  } else {
    next(new ExpressError(401, "Your are not Authorized to access this page"));
  }
};

module.exports.getUser = (req, res, next) => {
  const token = req.cookies.auth_token; // Get token from cookies
  if (token) {
    try {
      const decoded = jwt.verify(token, secretKey);
      req.user = decoded || null; // Attach user data
    } catch (error) {
      console.log("Invalid token, proceeding without user.");
      req.user = null; // Set to null if token is invalid
    }
  } else {
    req.user = null; // If no token, set user to null
  }

  res.locals.user = req.user || null; // Make user available in views
  next();
};