const express = require("express");
const path = require("path");
const cookieParser = require("cookie-parser");

const { connectToMongoDb } = require("./connect");
const { checkForAuthentication, restrictTo } = require("./middleware/auth");
const urlRoute = require("./routes/url");

const URL = require("./models/url");

const staticRouter = require("./routes/staticRouter");

const userRoute = require("./routes/user");

const app = express();
const PORT = 8001;

connectToMongoDb("mongodb://127.0.0.1:27017/short-url")
  .then(() => console.log("mongoDb connected"))
  .catch((err) => console.log("err", err));

app.set("view engine", "ejs");
app.set("views", path.resolve("./views"));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(checkForAuthentication);

app.use("/", staticRouter);
app.use("/url", restrictTo(["NORMAL","ADMIN"]), urlRoute);
app.use("/user", userRoute);
app.use("/analytics", urlRoute);

app.get("/url/:shortId", async (req, res) => {
  const shortId = req.params.shortId;
  const entry = await URL.findOneAndUpdate(
    { shortId },
    {
      $push: {
        visitHistory: {
          timestamp: Date.now(),
        },
      },
    }
  );

  return res.redirect(entry.redirectURL);
});

app.listen(PORT, () => console.log(`server is running at ${PORT}`));
