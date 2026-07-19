const express = require("express");
const cors = require("cors");
const session = require("express-session");
const multer = require("multer");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

app.set("view engine", "ejs");
app.use(express.static("public"));

app.use(session({
    secret: "1234",
    resave: false,
    saveUninitialized: false
}));

const upload = multer({
    storage: multer.memoryStorage()
});

const url = "mongodb://nnm24is097:nnm24is097@ac-ze7m8uf-shard-00-00.m3intsa.mongodb.net:27017,ac-ze7m8uf-shard-00-01.m3intsa.mongodb.net:27017,ac-ze7m8uf-shard-00-02.m3intsa.mongodb.net:27017/?ssl=true&replicaSet=atlas-5zhih1-shard-0&authSource=admin&appName=Cluster0";

const client = new MongoClient(url);

async function main() {

    await client.connect();

    console.log("Connected to MongoDB");

    const db = client.db("recipefinder");
    const users = db.collection("users");
    const recipes = db.collection("recipes");

    app.get("/", (req, res) => {
        res.render("login", { error: "" });
    });

    app.post("/login", async (req, res) => {

        const { email, password } = req.body;

        const user = await users.findOne({
            email,
            password
        });

        if (!user) {
            return res.render("login", {
                error: "Invalid Credentials"
            });
        }

        req.session.user = user.email;

        res.redirect("/admin");

    });

    app.get("/register", (req, res) => {
        res.render("signup", {
            error: ""
        });
    });

    app.post("/register", async (req, res) => {

        const { name, email, password } = req.body;

        const existing = await users.findOne({
            email
        });

        if (existing) {
            return res.render("signup", {
                error: "User already exists"
            });
        }

        await users.insertOne({
            name,
            email,
            password
        });

        res.redirect("/");

    });

    app.get("/admin", async (req, res) => {

        const data = await recipes.find().toArray();

        res.render("admin", {
            data
        });

    });

    app.get("/add", (req, res) => {
        res.render("add");
    });

    app.post("/add", upload.single("photo"), async (req, res) => {

        await recipes.insertOne({

            name: req.body.name,
            category: req.body.category,
            cookTime: req.body.cookTime,
            ingredients: req.body.ingredients.split(","),
            steps: req.body.steps.split(","),
            photo: req.file.buffer,
            contentType: req.file.mimetype,
            createdAt: new Date()

        });

        res.redirect("/admin");

    });

    app.get("/photo/:id", async (req, res) => {

        const recipe = await recipes.findOne({
            _id: new ObjectId(req.params.id)
        });

        if (!recipe) {
            return res.send("Recipe Not Found");
        }

        res.set("Content-Type", recipe.contentType);
        res.send(recipe.photo.buffer);

    });

    app.get("/delete/:id", async (req, res) => {

        await recipes.deleteOne({
            _id: new ObjectId(req.params.id)
        });

        res.redirect("/admin");

    });

    app.get("/edit/:id", async (req, res) => {

        const recipe = await recipes.findOne({
            _id: new ObjectId(req.params.id)
        });

        res.render("edit", {
            recipe
        });

    });

    app.post("/edit/:id", upload.single("photo"), async (req, res) => {

        const data = {

            name: req.body.name,
            category: req.body.category,
            cookTime: req.body.cookTime,
            ingredients: req.body.ingredients.split(","),
            steps: req.body.steps.split(",")

        };

        if (req.file) {

            data.photo = req.file.buffer;
            data.contentType = req.file.mimetype;

        }

        await recipes.updateOne(
            {
                _id: new ObjectId(req.params.id)
            },
            {
                $set: data
            }
        );

        res.redirect("/admin");

    });

    app.get("/recipe/:id", async (req, res) => {

        const recipe = await recipes.findOne({
            _id: new ObjectId(req.params.id)
        });

        res.render("recipe", {
            recipe
        });

    });

    app.get("/logout", (req, res) => {

        req.session.destroy();

        res.redirect("/");

    });

    app.listen(5000, () => {
        console.log("Server Running on Port 5000");
    });

}

<<<<<<< HEAD
main();
=======
main();
>>>>>>> 9b2852832c672380553908d42fa72eed86a4a96c
