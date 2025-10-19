## 🌍 Cram.ai

**Cram.ai** is an AI-powered educational game that turns study notes into an interactive learning adventure.  
Players upload their class notes, and the AI transforms them into summarized topics, example questions, and hints — creating a fun, visual way to study.

---

### 🎯 MVP Overview
In this initial version, users can:
- Upload up to **five text or PDF files** containing their class notes  
- Let **Gemini AI** summarize each topic and generate short example questions  
- Play through each topic as a **level** on a world map inspired by *Fireboy and Watergirl*  
- Earn **points** for correct answers and use them to buy hints or customize avatars  
- Learn from a friendly AI tutor (like **Professor Sol**) who gives hints and feedback  

As players answer questions correctly, the map gradually lights up, symbolizing how learning “heals” the world.

---

### 🌱 Eco-Theme
Knowledge growth restores nature: trees regrow, skies brighten, and the world becomes colorful again — linking learning with sustainability and positive impact.

---

### 🧠 Tech Stack
| Layer | Technology |
|--------|-------------|
| Frontend | React |
| Backend | Node/Express |
| AI Engine | Gemini AI |
| Database | MongoDB |

---

### 🔁 Game Loop
1. **Upload Notes**  
2. **AI Summarization & Question Generation**  
3. **Answer & Receive Feedback**  
4. **Unlock New Map Levels**  
5. **Restore the World**

---

### 🚀 Vision
Cram.ai makes studying **interactive, visual, and rewarding**.  
It blends **AI summarization, adaptive questioning, conversational tutoring,** and **gamified storytelling** to turn learning into a creative, world-restoring adventure.

---

## 🧑‍💻 Developer Guide

### 📁 Project Structure
```
cram.ai/
│
├── client/                # React frontend
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── App.js
│       └── index.js
│
├── server/                # Express backend
│   ├── models/
│   ├── routes/
│   ├── server.js
│   └── .env               # MongoDB URI and PORT
│
├── package.json           # Root package (runs both frontend & backend)
├── .gitignore
└── README.md
```

---

### ⚙️ Setup Instructions

#### 1️⃣ Clone the Repository
```bash
git clone https://github.com/Yosahin/cram.ai.git
cd cram.ai
```

#### 2️⃣ Install Dependencies
```bash
# Install root dependencies
npm install

# Install client dependencies
cd client
npm install
cd ..
```

#### 3️⃣ Configure Environment Variables
Create a `.env` file inside the `server/` folder:
```
MONGO_URI=mongodb+srv://cramaigame_db_user:IiRD3XYbDhsDgYnU@cramai.sh4qq3t.mongodb.net/
PORT=4000
```

#### 4️⃣ Run the App in Development
```bash
npm run dev
```
This runs both:
- **Backend** → http://localhost:4000  
- **Frontend** → http://localhost:3000  

---

### 🧩 Root Package Scripts
| Command | Description |
|----------|-------------|
| `npm run client` | Starts the React frontend |
| `npm run server` | Starts the Node.js backend using nodemon |
| `npm run dev` | Runs both frontend and backend concurrently |

---

### 🧱 Built With
- **React** — UI and interactive map  
- **Node.js / Express** — API and server logic  
- **MongoDB / Mongoose** — Data persistence  
- **Gemini AI API** — Summarization and question generation  

---

### 🧾 License
This project is currently in its MVP phase and for educational use only.

---

> _“Through knowledge, we heal the world.”_