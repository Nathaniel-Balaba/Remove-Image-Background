# 🎨 AI Background Remover

> [!NOTE]
> **This is an AI build.** This project was developed in collaboration with an AI coding assistant.

> Remove image backgrounds instantly using AI. Built with **Python Flask** + **rembg** + a pure HTML/CSS/JS frontend with glassmorphism design.

---

## ✨ Features

- 🚀 **AI-powered** background removal (runs locally via `rembg`)
- 🖼️ Drag-and-drop or file picker upload
- 🎨 Before/after preview with background color replacement
- 💾 Download as transparent PNG
- 🔐 Authentication (register/login via JWT)
- 📜 Image history (last 20 processed images)
- 💳 Stripe payments for Pro tier
- 🌙 Dark/light mode toggle
- 📱 Fully responsive design

---

## 🚀 Quick Start

### 1. Clone & navigate

```powershell
cd backend
```

### 2. Create virtual environment

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```powershell
pip install -r requirements.txt
```

> ⚠️ **Note:** `rembg` will download an AI model (~200MB) on first run. This is normal.

### 4. Set up environment variables

```powershell
Copy-Item .env.example .env
```

Edit `.env` with your values (Stripe keys are optional for basic use).

### 5. Run the Flask server

```powershell
python app.py
```

Flask will start at **http://localhost:5000** and serve the frontend automatically.

---

## 📁 Project Structure

```
backgroundRemover/
├── backend/
│   ├── app.py              # Flask application factory
│   ├── config.py           # Environment-based config
│   ├── models.py           # SQLAlchemy models (User, ImageHistory)
│   ├── routes/
│   │   ├── remove_bg.py    # POST /api/remove-bg
│   │   ├── auth.py         # POST /api/auth/register, login, GET /me
│   │   ├── history.py      # GET /api/history
│   │   └── payment.py      # POST /api/payment/create-checkout, webhook
│   ├── utils/
│   │   ├── file_utils.py   # File validation & saving
│   │   └── rembg_utils.py  # rembg wrapper
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── index.html
    ├── styles/main.css
    └── scripts/
        ├── app.js          # Upload, preview, download, dark mode
        ├── auth.js         # Login/signup modals, JWT, history
        └── payment.js      # Stripe checkout integration
```

---

## 🔑 Environment Variables

| Variable | Description | Required |
|---|---|---|
| `SECRET_KEY` | Flask secret key | Yes |
| `JWT_SECRET_KEY` | JWT signing key | Yes |
| `STRIPE_SECRET_KEY` | Stripe secret key | For payments |
| `STRIPE_PUBLISHABLE_KEY` | Stripe public key | For payments |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook secret | For payments |
| `STRIPE_PRICE_ID` | Stripe price ID for Pro plan | For payments |
| `FREE_USAGE_LIMIT` | Number of free removals (default: 3) | No |

---

## 🌐 API Endpoints

| Method | Route | Description |
|---|---|---|
| `POST` | `/api/remove-bg` | Upload image, returns base64 PNG |
| `POST` | `/api/auth/register` | Create account, returns JWT |
| `POST` | `/api/auth/login` | Login, returns JWT |
| `GET` | `/api/auth/me` | Get current user info (JWT required) |
| `GET` | `/api/history` | Get image history (JWT required) |
| `POST` | `/api/payment/create-checkout` | Create Stripe session (JWT required) |
| `POST` | `/api/payment/webhook` | Stripe webhook handler |

---

## 💳 Stripe Setup (Optional)

1. Create a [Stripe account](https://stripe.com)
2. Create a product & price in the Stripe Dashboard
3. Copy the `Price ID` to `STRIPE_PRICE_ID` in `.env`
4. Add your Stripe keys to `.env`
5. Set up webhook endpoint pointing to `/api/payment/webhook`

---

## 📄 License

MIT © 2026 BGRemover
