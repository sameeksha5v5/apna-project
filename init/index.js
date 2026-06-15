const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");

require("dotenv").config(); // simpler and safer

const MONGO_URL = process.env.ATLASDB_URL;

//const MONGO_URL = "mongodb://127.0.0.1:27017/voyara";

console.log("MAP_TOKEN:", process.env.MAP_TOKEN); // debug

const geocodingClient = mbxGeocoding({
  accessToken: process.env.MAP_TOKEN,
});

main()
  .then(() => {
    console.log("connected to db");
  })
  .catch((err) => {
    console.log(err);
  });

async function main() {
  await mongoose.connect(MONGO_URL);
}

const initDB = async () => {
  await Listing.deleteMany({});

  let updatedData = [];

  for (let obj of initData.data) {
    try {
      let response = await geocodingClient
        .forwardGeocode({
          query: `${obj.location}, ${obj.country}`,
          limit: 1,
        })
        .send();

      if (!response.body.features.length) {
        console.log("No geocoding result for:", obj.location);
        continue;
      }

      obj.owner = "6a308941d9cd15c6c76dfffb";
      obj.geometry = response.body.features[0].geometry;

      updatedData.push(obj);
    } catch (err) {
      console.log(`Error geocoding ${obj.location}:`, err.message);
    }
  }

  await Listing.insertMany(updatedData);
  console.log("data was initialized");
};

initDB();