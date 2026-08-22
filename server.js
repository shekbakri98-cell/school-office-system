const express = require('express');
const path = require('path');
// FIXED: Path redirected to inside the 'config' folder where db.js is located
const db = require('./config/db'); 

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Basic test route to verify server live status
app.get('/status', (req, res) => {
    res.json({ status: "Live", message: "Node.js school service running successfully." });
});

app.listen(PORT, () => {
    console.log(`Server is running smoothly on port ${PORT}`);
});
