const express = require("express");
const json2xml = require("json2xml");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const https = require('https');
const os = require('os');

const app = express();
const port = 3000;

const ApiUrl = "https://jsonplaceholder.typicode.com/posts";

app.get("/", (req, res) => {
  res.send(`
    <html>
      <head>
        <title>JSON to XML Converter</title>
        <style>
          body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
          .message { font-size: 20px; color: #4CAF50; }
        </style>
      </head>
      <body>
        <h1>Welcome to the JSON to XML Converter</h1>
        <div class="message">The application is running and ready to convert JSON data to XML!</div>
      </body>
    </html>
  `);
});

app.get("/:id", async (req, res) => {
  const id = req.params.id;

  try {
    // Disable SSL certificate validation
    const httpsAgent = new https.Agent({
      rejectUnauthorized: false,
    });


    // Fetch JSON data from API
    const response = await axios.get(`${ApiUrl}/${id}`, { httpsAgent });

    if (response.status !== 200) {
      return res.status(404).json({ message: "Data not found" });
    }

    const jsonData = response.data;

    const filteredJsonData = {
      userId: jsonData.userId,
      id: jsonData.id,
      title: jsonData.title,
    };

    // Convert JSON to XML
    const xmlData = json2xml(filteredJsonData, { header: true });

    const xmlFileName = `${id}.xml`;

    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Content-Disposition', `attachment; filename="${xmlFileName}"`);

    res.send(xmlData);

  } catch (error) {
    console.error("Error Occured", error);

    if (!res.headersSent) {
      res.status(500).json({ message: "Error" });
    }
  }
});

app.listen(port, () => {
  console.log(`Server running at Port ${port}`);
});
