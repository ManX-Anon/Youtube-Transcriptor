# YouTube Transcript Extension

A lightweight browser extension that lets you easily extract and view transcripts of YouTube videos. Quickly access video captions and transcripts without manually searching through YouTube's interface.

## ✨ Features

- **Extract Transcripts:** Get transcripts from YouTube videos with ease.
- **Easy to Use:** Simple and intuitive interface.
- **Download Transcript:** Download the entire transcript to your system as .txt pr .srt.
- **Time Stamps:** Access transcript text with corresponding timestamps (if available).
- **Fast & Lightweight:** Designed for a smooth browsing experience.
- **YouTube Integration:** Works directly with YouTube video pages.

## 🚀 Installation

### Install from Source

1. Clone this repository:

   ```bash
   git clone https://github.com/ManX-Anon/yt-transcript-extension.git
   ```

2. Navigate to the project directory:

   ```bash
   cd yt-transcript-extension
   ```

3. Open Google Chrome and navigate to:

   ```
   chrome://extensions/
   ```

4. Enable **Developer mode** (top-right corner).

5. Click **Load unpacked**.

6. Select the cloned project directory.

7. Open any YouTube video and start using the extension!

## 🛠️ Tech Stack

- HTML5
- Manifest
- JavaScript
- Chrome Extension APIs
- YouTube

## 📂 Project Structure

```text
yt-transcript-extension/
│
├── manifest.json       # Extension configuration
├── popup.html          # Extension popup interface
├── popup.css           # Popup styling
├── popup.js            # Popup functionality
├── content.js          # YouTube page interaction
├── background.js       # Background service worker
├── icons/              # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
│
└── README.md           # Project documentation
```

*Note: Update the structure above to match your actual project files.*

## 📖 Usage

1. Open YouTube.
2. Select and play a video with available captions.
3. Click the YouTube Transcript Extension icon.
4. Extract and view the available transcript.
5. Copy the transcript if needed.

## ⚙️ Requirements

- Google Chrome or a compatible Chromium-based browser.
- An active internet connection.
- A YouTube video with available captions or transcripts.

## 🤝 Contributing

Contributions are welcome!

1. Fork this repository.
2. Create a new branch:

   ```bash
   git checkout -b feature/your-feature
   ```

3. Commit your changes:

   ```bash
   git commit -m "Add: your feature"
   ```

4. Push to your branch:

   ```bash
   git push origin feature/your-feature
   ```

5. Open a Pull Request.

## 🐛 Issues & Feedback

Found a bug or have a feature request?

Feel free to open an issue in the GitHub repository.

## 📄 License

This project is licensed under the MIT License. See the `LICENSE` file for details.

---

<p align="center">
  Made with ❤️ for easier learning and content consumption.
</p>
