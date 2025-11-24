require("dotenv").config();
const cluster = require("cluster");
const os = require("os");
const connectDB = require("./database/connection");
const { port } = require("./constants");
const app = require("./app");

// Total CPUs
const totalCPUs = os.cpus().length;

// Clusterization
if(cluster.isPrimary) 
{
    console.log(`Primary process ${process.pid} is running`);
    console.log(`Spawning ${totalCPUs} worker processes...`);

    // Spawn workers
    for (let i = 0; i < totalCPUs; i++) cluster.fork();

    // Re-spwan dead workers
    cluster.on("exit", (worker, code, signal) => {
        console.log(`Worker ${worker.process.pid} died. Forking a new worker...`);
        cluster.fork();
    });
} 
else 
{
    // Worker processes
    connectDB()
    .then(() => {
        app.on("error", (error) => console.log(`Express app failed to listen! ${error}`));
        app.listen(port, () => console.log(`Worker ${process.pid} listening at port ${port}`));
    })
    .catch(error => console.log(`Database connection failed! ${error.message}`));
}