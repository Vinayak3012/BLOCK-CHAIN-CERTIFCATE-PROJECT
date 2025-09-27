require("dotenv").config();

const express = require("express");
const app = express();
const port = 8081;
const path = require("path");
const ejsMate = require("ejs-mate");
const mongoose = require("mongoose");
const session = require("express-session");
const flash = require("connect-flash");
const ExpressError = require("./ExpressError");
const cookieParser = require("cookie-parser");
const { getUser } = require("./middleware");

// const methodOverride = require("method-override");

//routes
const certRoutes = require("./routes/cert");
const userRoutes = require("./routes/user");
const blockRoutes = require("./routes/block");
const adminRoutes = require("./routes/admin");

main()
  .then(() => {
    console.log("DB connected successfully!");
  })
  .catch((err) => console.log(err));

async function main() {
  await mongoose.connect("mongodb://127.0.0.1:27017/cert");
}

//middlewares
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.json()); // ✅ Parses JSON body
app.use(express.urlencoded({ extended: true })); // ✅ Parses form data
app.use(express.static(path.join(__dirname, "public")));
app.engine("ejs", ejsMate); // for includes and layouts
// app.use(methodOverride("_method"));

app.use(
  session({
    secret: "your-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false }, // Set to true if using HTTPS
  })
);

app.use(flash());
app.use(cookieParser());

app.use(getUser);

app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  next();
});

//routes
app.use("/cert", certRoutes);
app.use("/block", blockRoutes);
app.use("/admin", adminRoutes);
app.use("/", userRoutes);

//main Home page
app.get("/", (req, res) => {
  return res.render("home.ejs");
});

// page not found
app.use((req, res, next) => {
  next(new ExpressError(404, "Page Not Found"));
});

//error catching middleware
app.use((err, req, res, next) => {
  // console.log(err);
  let { statusCode = 500, message = "Something Went Wrong" } = err;
  res.status(statusCode).render("error.ejs", { err });
});

app.listen(port, () => {
  console.log(`server is listening at ${port}`);
});
