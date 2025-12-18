# Zi Wei Mystic Fortune 🔮

A mystical fortune-telling web application that combines the ancient wisdom of **Zi Wei Dou Shu** (Purple Star Astrology) and **Chinese Physiognomy** (Face Reading) with the power of modern **Google Gemini AI**.

![App Screenshot](https://via.placeholder.com/800x400?text=Zi+Wei+Mystic+Fortune+Preview)

## ✨ Features

- **Zi Wei Dou Shu Prediction**: Generates detailed fortune reports for the current year and future milestones based on birth date and time.
- **AI Physiognomy Analysis**: Upload a photo of your face or ear to receive an AI-powered reading of facial features, ear shape, and moles.
- **Aura Visualization**: Generates a unique, abstract artistic representation of your "personality color" and aura.
- **Mystical Chatbot**: Real-time conversation with an AI oracle for follow-up questions about destiny and stars.
- **Immersive UI**: A responsive, star-filled interface with mysterious animations and soundscapes.

## 🛠️ Tech Stack

- **Frontend**: React (v19), TypeScript
- **Styling**: Tailwind CSS (via CDN for lightweight setup), Custom CSS animations.
- **AI Models**: Google Gemini API (`gemini-3-pro-preview`, `gemini-2.5-flash-image`, `gemini-3-pro-image-preview`).
- **Build Tool**: Vite.

## 🚀 Getting Started

Follow these instructions to set up the project locally.

### Prerequisites

- [Node.js](https://nodejs.org/) (version 18 or higher)
- A Google Cloud Project with the [Gemini API](https://ai.google.dev/) enabled.
- An API Key from Google AI Studio.

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/zi-wei-mystic-fortune.git
   cd zi-wei-mystic-fortune
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment Variables**
   Create a `.env` file in the root directory and add your Google Gemini API Key:
   ```env
   API_KEY=your_actual_api_key_here
   ```

4. **Run the Development Server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser to view the app.

## 📦 Building and Deployment

To create a production build:

```bash
npm run build
```

The output will be in the `dist` directory. You can deploy this static folder to any hosting provider.

### Deploying to Vercel

1. Install Vercel CLI: `npm i -g vercel`
2. Run `vercel`.
3. Set the `API_KEY` environment variable in the Vercel project settings.

### Deploying to Netlify

1. Drag and drop the `dist` folder to Netlify Drop, or connect your GitHub repo.
2. Ensure you set the `API_KEY` in Site Settings > Build & Deploy > Environment.

## 📂 Project Structure

- `index.html`: Entry point.
- `src/`: (Root in this repo)
  - `App.tsx`: Main application component.
  - `services/geminiService.ts`: Handles all interactions with the Gemini API.
  - `components/`: Reusable UI components like `StarBackground` and `ChatWidget`.
  - `types.ts`: TypeScript interfaces for type safety.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.
