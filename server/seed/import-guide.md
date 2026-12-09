# Importing catalog seed data

Use MongoDB Compass or `mongoimport` to import `products.json` into the `products` collection and `categories.json` into the `categories` collection of a development database.

For example, after setting `MONGO_URI` in your local environment, run:

```sh
mongoimport --uri "$MONGO_URI" --collection products --file products.json --jsonArray
mongoimport --uri "$MONGO_URI" --collection categories --file categories.json --jsonArray
```

The automated `npm run seed` script imports products and clears the current products collection first. Use it only with a disposable development database. No user seed records are provided.
