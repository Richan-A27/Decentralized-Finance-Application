# Decentralized Finance Application

A full-stack financial management and decentralized finance (DeFi) platform featuring automated transaction categorization, machine learning-driven forecasting, Web3 smart contract integration, a web frontend, and a mobile application.

---

## 🏗 System Architecture

* **Backend (`/backend`)**: Built with **Python (FastAPI)**, **SQLAlchemy**, and **Pydantic**. Includes an ML pipeline built with `scikit-learn`, `pandas`, and `statsmodels` for transaction classification and forecasting.
* **Frontend (`/frontend`)**: Web dashboard built with **React**, **Vite**, and **Tailwind CSS**.
* **Mobile (`/mobile`)**: Cross-platform mobile application developed with **Flutter** (iOS & Android).
* **Blockchain (`/blockchain`)**: Ethereum smart contracts built using **Solidity** and managed with **Hardhat**.
* **Database**: PostgreSQL support via Docker Compose (`docker-compose.yml`) alongside local SQLite support (`finance.db`).

---

## 🚀 Getting Started

### Prerequisites
* **Python 3.10+**
* **Node.js 18+** & `npm`
* **Flutter SDK** (for mobile development)
* **Docker & Docker Compose** (optional, for PostgreSQL)

---

### 🔧 Setup & Installation

#### 1. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Run database migrations and start server
python main.py
```
The FastAPI backend will start at `http://127.0.0.1:8000` (API docs available at `/docs`).

#### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

#### 3. Blockchain (Smart Contracts)
```bash
cd blockchain
npm install
npx hardhat compile
```

#### 4. Mobile Application
```bash
cd mobile
flutter pub get
flutter run
```

---

## 📊 Features
- 💳 **Transaction Ingestion & Parsing**: Import and process bank statements CSV files.
- 🤖 **ML Categorization & Analytics**: Machine learning models auto-categorize spending and forecast future financial trends.
- 🔗 **Blockchain Integration**: Smart contracts for decentralized financial operations.
- 📱 **Multi-Platform Access**: Responsive web interface and native mobile app.

---

## 📄 License
This project is licensed under the MIT License.
