# Santhosh's Watch Collection

Attractive full-stack watch shopping website built with HTML, CSS, JavaScript, Node.js, Express, MySQL, and Nodemailer.

## Features

- Luxurious landing page with curated watch collection
- Shopping cart with live quantity updates and delivery fare calculation
- Checkout form that collects the buyer's details
- Orders stored in MySQL
- Contact page that sends messages directly to your inbox
- Automatic database table creation and starter watch data seeding

## Run Locally

1. Install dependencies:

   ```bash
   npm.cmd install
   ```

2. Make sure your MySQL database exists and your environment variables are set in `.env`.

3. Start the project:

   ```bash
   npm.cmd run dev
   ```

4. Open [http://localhost:5000](http://localhost:5000)

## Railway Notes

- Railway MySQL usually gives you a remote host instead of `localhost`.
- When deploying to Railway, replace the database values in `.env` or Railway variables with Railway's actual host, port, database, username, and password.
- If Railway requires SSL, set `DB_SSL=true`.

## Main Routes

- `/` - home page with collection, cart, and checkout
- `/contact` - contact form page
- `/api/watches` - product catalog
- `/api/orders` - create order
- `/api/contact` - send contact message
