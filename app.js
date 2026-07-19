const express = require("express");
const cors = require("cors");
const session = require("express-session");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(cors({
    origin: "http://localhost:3000",
    credentials: true
}));

app.use(
    session({
        secret: "recipefinder123",
        resave: false,
        saveUninitialized: false
    })
);

const url =
"mongodb://nnm24is097:nnm24is097@ac-ze7m8uf-shard-00-00.m3intsa.mongodb.net:27017,ac-ze7m8uf-shard-00-01.m3intsa.mongodb.net:27017,ac-ze7m8uf-shard-00-02.m3intsa.mongodb.net:27017/?ssl=true&replicaSet=atlas-5zhih1-shard-0&authSource=admin&appName=Cluster0";const client = new MongoClient(url);

async function main() {

    await client.connect();

    console.log("Connected to MongoDB");

    const db = client.db("recipefinder");

    const admins = db.collection("admins");
    const recipes = db.collection("recipes");

    function checkAdmin(req, res, next) {

        if (!req.session.admin) {

            return res.status(401).json({
                message: "Unauthorized"
            });

        }

        next();

    }

    app.get("/", (req, res) => {

        res.json({
            message: "Recipe Finder REST API Running"
        });

    });

    app.post("/signup", async (req, res) => {

        try {

            const {
                name,
                email,
                password
            } = req.body;

            const existing = await admins.findOne({
                email
            });

            if (existing) {

                return res.status(400).json({
                    message: "Email already exists"
                });

            }

            await admins.insertOne({

                name,
                email,
                password

            });

            res.status(201).json({
                message: "Account Created Successfully"
            });

        } catch (err) {

            res.status(500).json({
                message: "Server Error"
            });

        }

    });

    app.post("/login", async (req, res) => {

        try {

            const {
                email,
                password
            } = req.body;

            const admin = await admins.findOne({

                email,
                password

            });

            if (!admin) {

                return res.status(401).json({
                    message: "Invalid Credentials"
                });

            }

            req.session.admin = admin.email;

            res.json({

                message: "Login Successful",
                admin: admin.name

            });

        } catch (err) {

            res.status(500).json({
                message: "Server Error"
            });

        }

    });

    app.get("/logout", (req, res) => {

        req.session.destroy(() => {

            res.json({
                message: "Logout Successful"
            });

        });

    });
        app.get("/recipes", async (req, res) => {

    try {

        const data = await recipes.find().toArray();

        res.json(data);

    } catch (err) {

        res.status(500).json({
            message: "Server Error"
        });

    }

});
app.get("/recipes/name/:name", async (req, res) => {

    try {

        const recipe = await recipes.findOne({
            name: {
                $regex: "^" + req.params.name + "$",
                $options: "i"
            }
        });

        if (!recipe) {
            return res.status(404).json({
                message: "Recipe Not Found"
            });
        }

        res.json(recipe);

    } catch (err) {

        res.status(500).json({
            message: "Server Error"
        });

    }

});

app.get("/recipes/:id", async (req, res) => {

    try {

        const recipe = await recipes.findOne({
            _id: new ObjectId(req.params.id)
        });

        if (!recipe) {

            return res.status(404).json({
                message: "Recipe Not Found"
            });

        }

        res.json(recipe);

    } catch (err) {

        res.status(500).json({
            message: "Server Error"
        });

    }

});

app.get("/recipes/search", async (req, res) => {

    try {

        const keyword = req.query.name || "";

        const data = await recipes.find({

            name: {
                $regex: keyword,
                $options: "i"
            }

        }).toArray();

        res.json(data);

    } catch (err) {

        res.status(500).json({
            message: "Server Error"
        });

    }

});

app.post("/recipes", checkAdmin, async (req, res) => {

    try {

        const {
            name,
            category,
            image,
            video,
            description,
            ingredients,
            steps,
            cookTime,
            difficulty
        } = req.body;

        await recipes.insertOne({

            name,
            category,
            image,
            video,
            description,
            ingredients,
            steps,
            cookTime,
            difficulty,
            createdAt: new Date()

        });

        res.status(201).json({
            message: "Recipe Added Successfully"
        });

    } catch (err) {

        res.status(500).json({
            message: "Server Error"
        });

    }

});

app.put("/recipes/:id", checkAdmin, async (req, res) => {

    try {

        const {
            name,
            category,
            image,
            video,
            description,
            ingredients,
            steps,
            cookTime,
            difficulty
        } = req.body;

        const result = await recipes.updateOne(

            {
                _id: new ObjectId(req.params.id)
            },

            {
                $set: {
                    name,
                    category,
                    image,
                    video,
                    description,
                    ingredients,
                    steps,
                    cookTime,
                    difficulty
                }
            }

        );

        if (result.matchedCount === 0) {

            return res.status(404).json({
                message: "Recipe Not Found"
            });

        }

        res.json({
            message: "Recipe Updated Successfully"
        });

    } catch (err) {

        res.status(500).json({
            message: "Server Error"
        });

    }

});

app.delete("/recipes/:id", checkAdmin, async (req, res) => {

    try {

        const result = await recipes.deleteOne({

            _id: new ObjectId(req.params.id)

        });

        if (result.deletedCount === 0) {

            return res.status(404).json({
                message: "Recipe Not Found"
            });

        }

        res.json({
            message: "Recipe Deleted Successfully"
        });

    } catch (err) {

        res.status(500).json({
            message: "Server Error"
        });

    }

});
app.listen(5000, () => { console.log("Server Running on http://localhost:5000"); }); }
 main();
