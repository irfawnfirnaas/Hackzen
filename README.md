# EduVision AI – Classroom Companion

EduVision AI is a modern, accessible full-stack educational companion designed to help students with physical disabilities and accessibility needs study independently at home. Using AI, Computer Vision, and Speech Synthesis, it transforms standard textbooks, notes, and diagrams into interactive, accessible study aids.

---

## 🌟 Key Features

* **🎨 Premium MD3/Apple Spacing Login & Registration**: Translucent glassmorphism forms, floating background glows, large `48px` action touch targets, and automatic visual pop-up notifications (no distracting startup sounds).
* **📚 Scanned Document Library & OCR**: Upload pages or take photos using the device camera. The backend extracts text using **Tesseract.js OCR** and adds it to your database.
* **🔬 OpenAI Vision Diagram Analysis**: Upload structural diagrams (Biology cells, Electronics circuits, Physics Lorentz vectors, Chemistry molecules). The backend uses **OpenAI Vision** (`gpt-4o-mini`) to overlay interactive hotspot markers at percentage coordinates, describing components upon click.
* **🤖 Smart OpenAI Tutor Chatbot (RAG)**: Chat with a note-aware tutor. It automatically scans your study library for keyword relevance, builds context, and answers questions.
* **📁 Direct Chat Attachments**: Upload a file directly in the chat bar. The system processes OCR and immediately returns a comprehensive AI study summary.
* **🔊 Text-to-Speech (TTS) Sync**: Highlights text as it speaks. Pausing or closing a note saves your exact reading word index to MongoDB. Reopening the note resumes reading from that exact word.

---

## ⚙️ Tech Stack

* **Frontend**: Vanilla HTML5 (Semantic elements), CSS3 (Custom properties, grid, flexbox), ES6 JavaScript.
* **Backend**: Node.js, Express.js, MongoDB, Mongoose.
* **Third-Party Libraries**: `tesseract.js` (OCR), `multer` (Upload processing), `jsonwebtoken` (Security tokens), `bcryptjs` (Password hashing).
* **AI Engine**: OpenAI Chat Completions & Vision API.

---

## 📂 Project Structure

```
eduvision-ai/
├── index.html                  # Frontend Accessible Client UI
├── styles.css                  # Custom styling variables, glassmorphism & keyframes
├── app.js                      # Client-side application state and logic
└── backend/                    # Node.js Express Backend Service
    ├── package.json            # Node backend dependencies
    ├── .env                    # Config parameters (JWT, MongoDB, OpenAI Key)
    ├── uploads/                # Scanned uploads directory
    └── src/
        ├── server.js           # Server entry point
        ├── app.js              # Express app routing configuration
        ├── config/             # DB and Swagger setups
        ├── middleware/         # JWT filter and Multer upload settings
        ├── models/             # Mongoose DB Schemas
        ├── controllers/        # Request handling endpoints
        ├── services/           # OCR, Diagram parsing, and OpenAI wrappers
        └── routes/             # Protected / unprotected route maps
```

---

## 🚀 Setup & Installation Instructions

### Prerequisites
* **Node.js** (v18 or higher recommended)
* **MongoDB** (Local instance or Atlas cloud cluster)
* **OpenAI API Key** (Optional, falls back to mock engines if empty)

### 1. Backend Server Setup
1. Open your terminal and navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure the environment variables. Rename/create `.env` and fill in your keys:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/eduvision
   JWT_SECRET=your_jwt_secret_passphrase
   JWT_EXPIRES_IN=7d
   OPENAI_API_KEY=sk-proj-YourOpenAiKeyHere
   ```
4. Start the server:
   ```bash
   npm start
   ```
   The backend will run on **`http://localhost:5000/api`**.

### 2. Frontend Client Setup
Since the frontend consists of static assets, you can run it using any simple local HTTP server (like VS Code Live Server or `http-server` npm package):
```bash
# In the root project folder:
npx http-server -p 8000
```
Open **`http://localhost:8000/index.html`** in your browser.

---

## 🧪 Running Integration Tests

We have written several testing scripts inside the `backend/` folder to verify all API endpoints and database logic:

* **Static MVC Compilation Check**:
  ```bash
  node backend_check.js
  ```
* **TTS Reading Progress Sync Test**:
  ```bash
  node verify_progress.js
  ```
* **Diagram Hotspots Extraction Test**:
  ```bash
  node verify_diagrams.js
  ```
* **AI Tutor RAG Chat History Test**:
  ```bash
  node verify_chat.js
  ```
* **Chat Attachment Upload Analysis Test**:
  ```bash
  node verify_attachment_analysis.js
  ```
* **OpenAI Vision Diagram Analysis Test**:
  ```bash
  node verify_diagrams_openai.js
  ```

---

## 📖 Swagger API Reference Docs
To view the complete list of endpoint schemas, parameters, and payloads, start the backend server and open:
👉 **`http://localhost:5000/api-docs`**
