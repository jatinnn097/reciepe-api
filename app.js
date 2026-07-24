const express = require("express");
const cors = require("cors");
const session = require("express-session");
const multer = require("multer");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(cors({
    origin: "http://localhost:3000",
    credentials: true
}));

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
    const reviews = db.collection("reviews");

    function isLoggedIn(req, res, next) {

    if (!req.session.user) {

        return res.status(401).json({
            success: false,
            message: "Please Login"
        });

    }

    next();

}

function isAdmin(req, res, next) {

    if (!req.session.user) {

        return res.status(401).json({
            success: false,
            message: "Please Login"
        });

    }

    if (req.session.user.role !== "admin") {

        return res.status(403).json({
            success: false,
            message: "Admin Only"
        });

    }

    next();

}

    app.get("/", (req, res) => {
        res.json({
            message: "Recipe Finder API Running"
        });
    });

app.post("/signup", async (req, res) => {

    try {

        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        const existing = await users.findOne({ email });

        if (existing) {
            return res.status(400).json({
                success: false,
                message: "User already exists"
            });
        }

        await users.insertOne({

            name,
            email,
            password,
            role: "user",
            createdAt: new Date()

        });

        res.json({
            success: true,
            message: "Signup Successful"
        });

    } catch (err) {

        res.status(500).json({
            success: false,
            message: err.message
        });

    }

});
app.post("/user-login", async (req, res) => {

    try {

        const { email, password } = req.body;

        const user = await users.findOne({

            email,
            password,
            role: "user"

        });

        if (!user) {

            return res.status(401).json({

                success: false,
                message: "Invalid User Credentials"

            });

        }

        req.session.user = {

            id: user._id,
            name: user.name,
            email: user.email,
            role: "user"

        };

        res.json({

            success: true,
            message: "User Login Successful",
            user: req.session.user

        });

    } catch (err) {

        res.status(500).json({

            success: false,
            message: err.message

        });

    }

});
app.post("/admin-login", (req, res) => {

    const { email, password } = req.body;

    if (

        email !== "admin123@gmail.com" ||
        password !== "admin"

    ) {

        return res.status(401).json({

            success: false,
            message: "Invalid Admin Credentials"

        });

    }

    req.session.user = {

        id: "admin",

        name: "Administrator",

        email: "admin123@gmail.com",

        role: "admin"

    };

    res.json({

        success: true,
        message: "Admin Login Successful",
        user: req.session.user

    });

});



    app.get("/logout", (req, res) => {

        req.session.destroy(() => {
            res.json({
                success: true,
                message: "Logout Successful"
            });
        });

    });
    app.get("/me", (req, res) => {

    if (!req.session.user) {
        return res.json(null);
    }

    res.json(req.session.user);

});

    app.get("/recipes", async (req, res) => {

    try {

        const data = await recipes.find().toArray();

        for (let recipe of data) {

            const recipeReviews = await reviews.find({
                recipeId: recipe._id
            }).toArray();

            recipe.totalReviews = recipeReviews.length;

            if (recipeReviews.length > 0) {

                let total = 0;

                recipeReviews.forEach(r => {
                    total += Number(r.rating);
                });

                recipe.averageRating = Number(
                    (total / recipeReviews.length).toFixed(1)
                );

            } else {

                recipe.averageRating = 0;

            }

        }

        res.json(data);

    } catch (err) {

        res.status(500).json({
            success: false,
            message: err.message
        });

    }

});
    app.post("/recipes", isAdmin, upload.single("photo"), async (req, res) => {

        try {

            const recipe = {
                name: req.body.name,
                category: req.body.category,
                cookTime: req.body.cookTime,
                ingredients: req.body.ingredients.split(","),
                steps: req.body.steps.split(","),
                photo: req.file ? req.file.buffer : null,
                contentType: req.file ? req.file.mimetype : null,
                createdAt: new Date()
            };

            await recipes.insertOne(recipe);

            res.json({
                success: true,
                message: "Recipe Added Successfully"
            });

        } catch (err) {

            res.status(500).json({
                success: false,
                message: err.message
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
                success: false,
                message: "Recipe Not Found"
            });

        }

        const recipeReviews = await reviews.find({
            recipeId: recipe._id
        }).toArray();

        recipe.totalReviews = recipeReviews.length;

        if (recipeReviews.length > 0) {

            let total = 0;

            recipeReviews.forEach(r => {
                total += Number(r.rating);
            });

            recipe.averageRating = Number(
                (total / recipeReviews.length).toFixed(1)
            );

        } else {

            recipe.averageRating = 0;

        }

        res.json(recipe);

    } catch (err) {

        res.status(500).json({
            success: false,
            message: err.message
        });

    }

});
    app.post("/recipes/:id/review", isLoggedIn, upload.single("photo"), async (req, res) => {

    try {

        const recipe = await recipes.findOne({
            _id: new ObjectId(req.params.id)
        });

        if (!recipe) {
            return res.status(404).json({
                success: false,
                message: "Recipe Not Found"
            });
        }

        const review = {

            recipeId: new ObjectId(req.params.id),

            userId: req.session.user.id,

            userName: req.session.user.name,

            rating: Number(req.body.rating),

            comment: req.body.comment,

            photo: req.file ? req.file.buffer : null,

            contentType: req.file ? req.file.mimetype : null,

            createdAt: new Date()

        };

        await reviews.insertOne(review);

        res.json({

            success: true,

            message: "Review Added Successfully"

        });

    } catch (err) {

        res.status(500).json({

            success: false,

            message: err.message

        });

    }

});
app.get("/recipes/:id/reviews", async (req, res) => {

    try {

        const data = await reviews.find({

            recipeId: new ObjectId(req.params.id)

        }).sort({

            createdAt: -1

        }).toArray();

        res.json(data);

    } catch (err) {

        res.status(500).json({

            success: false,

            message: err.message

        });

    }

});
app.get("/review-photo/:id", async (req, res) => {

    try {

        const review = await reviews.findOne({

            _id: new ObjectId(req.params.id)

        });

        if (!review || !review.photo) {

            return res.status(404).send("Image Not Found");

        }

        res.set("Content-Type", review.contentType);

        res.send(review.photo.buffer);

    } catch (err) {

        res.status(500).send(err.message);

    }

});

    app.get("/photo/:id", async (req, res) => {

    try {

        const recipe = await recipes.findOne({
            _id: new ObjectId(req.params.id)
        });

        if (!recipe || !recipe.photo) {
            return res.status(404).send("Image Not Found");
        }

        res.set("Content-Type", recipe.contentType);

        // convert MongoDB Binary to Buffer
        res.send(recipe.photo.buffer);

    } catch (err) {

        console.log(err);
        res.status(500).send(err.message);

    }

});

    app.put("/recipes/:id", isAdmin, upload.single("photo"), async (req, res) => {

        try {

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

            res.json({
                success: true,
                message: "Recipe Updated Successfully"
            });

        } catch (err) {

            res.status(500).json({
                success: false,
                message: err.message
            });

        }

    });

    app.delete("/recipes/:id", isAdmin, async (req, res) => {

        try {

            await recipes.deleteOne({
                _id: new ObjectId(req.params.id)
            });

            res.json({
                success: true,
                message: "Recipe Deleted Successfully"
            });

        } catch (err) {

            res.status(500).json({
                success: false,
                message: err.message
            });

        }

    });
    app.delete("/reviews/:id", isAdmin, async (req, res) => {

    try {

        await reviews.deleteOne({

            _id: new ObjectId(req.params.id)

        });

        res.json({

            success: true,

            message: "Review Deleted"

        });

    } catch (err) {

        res.status(500).json({

            success: false,

            message: err.message

        });

    }

});

   app.get("/recipes/search/:name", async (req, res) => {

    try {

        const data = await recipes.find({

            name: {
                $regex: req.params.name,
                $options: "i"
            }

        }).toArray();

        for (let recipe of data) {

            const recipeReviews = await reviews.find({
                recipeId: recipe._id
            }).toArray();

            recipe.totalReviews = recipeReviews.length;

            if (recipeReviews.length > 0) {

                let total = 0;

                recipeReviews.forEach(r => {
                    total += Number(r.rating);
                });

                recipe.averageRating = Number(
                    (total / recipeReviews.length).toFixed(1)
                );

            } else {

                recipe.averageRating = 0;

            }

        }

        res.json(data);

    } catch (err) {

        res.status(500).json({
            success: false,
            message: err.message
        });

    }

});

app.get("/recipes/category/:category", async (req, res) => {

    try {

        const data = await recipes.find({
            category: req.params.category
        }).toArray();

        for (let recipe of data) {

            const recipeReviews = await reviews.find({
                recipeId: recipe._id
            }).toArray();

            recipe.totalReviews = recipeReviews.length;

            if (recipeReviews.length > 0) {

                let total = 0;

                recipeReviews.forEach(r => {
                    total += Number(r.rating);
                });

                recipe.averageRating = Number(
                    (total / recipeReviews.length).toFixed(1)
                );

            } else {

                recipe.averageRating = 0;

            }

        }

        res.json(data);

    } catch (err) {

        res.status(500).json({
            success: false,
            message: err.message
        });

    }

});

    app.listen(5000, () => {
        console.log("Server Running on Port 5000");
    });

} 

main().catch(err => {
    console.log(err);
});
