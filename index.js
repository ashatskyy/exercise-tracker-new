const express = require("express");
const app = express();

const cors = require("cors");
require("dotenv").config();

app.use(cors());
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/views/index.html");
});

const mongoose = require("mongoose");

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const slenderNameSchema = new mongoose.Schema({
  name: { type: String, required: true },
});

const SlenderNameModel = mongoose.model(
  "SlenderNameModel",
  slenderNameSchema,
  "slenderName"
);

app.post("/api/users", async (req, res) => {
  try {
    if (!req.body.username) {
      return res.status(400).json({ error: "Username is required" });
    }

    const newEntry = new SlenderNameModel({ name: req.body.username });
    const savedEntry = await newEntry.save();

    res.json({ username: savedEntry.name, _id: savedEntry._id });
  } catch (err) {
    console.error("Error saving to DB:", err);
    res.status(500).json({ error: "Failed to save user" });
  }
});

app.get("/api/users", async (req, res) => {
  try {
    const users = await SlenderNameModel.find({}, "_id name");
    const result = users.map((user) => ({
      username: user.name,
      _id: user._id,
    }));
    res.json(result);
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

const slenderExerciseSchema = new mongoose.Schema({
  username_id: { type: mongoose.Schema.Types.ObjectId, required: true },
  description: { type: String, required: true },
  duration: { type: Number, required: true },
  date: { type: String, required: true },
});

const slenderExerciseModel = mongoose.model(
  "slenderExerciseModel",
  slenderExerciseSchema,
  "slenderExercise"
);

app.post("/api/users/:_id/exercises", async (req, res) => {
  try {
    const id = req.params._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.json({ error: "User not found" });
    }

    const idInDb = await SlenderNameModel.findById(id);

    if (!idInDb) {
      return res.json({ error: "User not found" });
    }

    if (!req.body.description) {
      return res.json({ error: "Exercise description must be provided" });
    }

    if (!req.body.duration) {
      return res.json({ error: "Exercise duration must be provided" });
    }

    let date;

    if (req.body.date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(req.body.date)) {
        return res.json({
          error: "Exercise date must be provided in correct form yyyy-mm-dd",
        });
      }
      date = new Date(req.body.date).toDateString(); 
    } else {
      date = new Date().toDateString(); 
    }

    const newEntry = new slenderExerciseModel({
      username_id: id,
      description: String(req.body.description),
      duration: Number(req.body.duration),
      date: date,
    });

    const savedEntry = await newEntry.save();

    res.json({
      username: idInDb.name,
      description: savedEntry.description,
      duration: savedEntry.duration,
      date: savedEntry.date,
      _id: savedEntry.username_id,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Fail to post" });
  }
});

app.get("/api/users/:_id/logs", async (req, res) => {
  try {
    const id = req.params._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }

    const user = await SlenderNameModel.findById(id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

   
    let exercises = await slenderExerciseModel.find(
      { username_id: id },
      "description duration date"
    );

 
    let fromDate = req.query.from ? new Date(req.query.from) : null;
    let toDate = req.query.to ? new Date(req.query.to) : null;
    let limit = req.query.limit ? Number(req.query.limit) : null;

    
    if (fromDate) {
      exercises = exercises.filter(ex => new Date(ex.date) >= fromDate);
    }
    if (toDate) {
      exercises = exercises.filter(ex => new Date(ex.date) <= toDate);
    }

  
    let log = exercises.map(ex => ({
      description: String(ex.description),
      duration: Number(ex.duration),
      date: new Date(ex.date).toDateString()
    }));

   
    if (limit) {
      log = log.slice(0, limit);
    }

    res.json({
      username: user.name,
      count: log.length,
      _id: id,
      log: log,
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Fail to get logs" });
  }
});

const listener = app.listen(process.env.PORT || 3000, () => {
  console.log("Your app is listening on port " + listener.address().port);
});
