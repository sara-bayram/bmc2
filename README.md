# BMC – Bayram Medical Center

BMC is a full-stack clinic management system developed using React, Node.js, Express, and MongoDB Atlas.

---

# Technologies Used

- React.js
- Node.js
- Express.js
- MongoDB Atlas

---

# Requirements

Before running the project, make sure the following are installed:

- Node.js
- npm
- MongoDB Atlas account
- Git (optional)

Downloads:

- Node.js: :contentReference[oaicite:0]{index=0}
- MongoDB Atlas: :contentReference[oaicite:1]{index=1}

---

# MongoDB Atlas Setup

## 1. Create a MongoDB Atlas Account

1. Open:
   https://www.mongodb.com/atlas

2. Click **Try Free**

3. Create an account using:
   - Google account
   - GitHub account
   - or Email and Password

4. Verify your email if required

---

## 2. Create a New Cluster

1. After logging in, click **Create**

2. Choose:
   - **M0 Free Cluster** (free plan)

3. Select:
   - Provider: AWS
   - Region: nearest region

4. Enter a cluster name if desired

5. Click **Create Deployment**

---

## 3. Create a Database User

1. Enter a username and password for the database user

Example:

```text
Username: bmc_user
Password: your_password
```

2. Save the username and password carefully

3. Click **Create Database User**

---

## 4. Add IP Address to Network Access

1. Go to:

```text
Security → Network Access
```

2. Click **Add IP Address**

3. Choose:

```text
Allow Access from Anywhere
```

This adds:

```text
0.0.0.0/0
```

4. Click **Confirm**

---

## 5. Get the MongoDB Connection String

1. Go to:

```text
Database → Connect
```

2. Click:

```text
Drivers
```

3. Copy the connection string

Example:

```env
mongodb+srv://username:password@cluster.mongodb.net/bmc
```

4. Replace:
   - `username` with your database username
   - `password` with your database password

---

## 6. Add Connection String to .env File

Inside the backend folder, create a `.env` file and add:

```env
MONGODB_URI=your_mongodb_connection_string
```

Example:

```env
MONGODB_URI=mongodb+srv://bmc_user:password123@cluster.mongodb.net/bmc
```

---

## Important Notes

- MongoDB Atlas must be connected before running the backend server
- Make sure the IP address is added correctly in Network Access
- Keep database credentials private

---

# Environment Variables

Create a `.env` file inside the `backend` folder and add:

```env
MONGODB_URI=your_mongodb_connection_string

PORT=5000
NODE_ENV=development

JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=60d

SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email
SMTP_PASS=your_password
EMAIL_FROM="Bayram Medical Center <noreply@example.com>"

CLIENT_URL=http://localhost:3000

EMAIL_ENABLED=true
```
Check .env.example for more info
---

# Installation

## Backend

Open terminal inside the backend folder:

```bash
npm install
npm run dev
```

---

## Frontend

Open terminal inside the frontend folder:

```bash
npm install
npm start
```

---

# Notes

- Make sure MongoDB Atlas connection is configured correctly before running the project.

# Running the Project

Before running the project:

1. Open MongoDB Atlas
2. Make sure the cluster is created and connected
3. Verify that the IP address is added in Network Access

---

## Start Backend

Open terminal inside the project folder:

```bash
cd backend
npm install
node server.js
```

If the server starts successfully, the backend will run on:

```text
http://localhost:5000
```

---

## Start Frontend

Open another terminal:

```bash
cd frontend
npm install
npm start
```

The frontend will run on:

```text
http://localhost:3000
```