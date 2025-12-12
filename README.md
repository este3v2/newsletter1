# NewsletterGen AI

AI-powered newsletter creation tool that helps content creators generate high-quality, on-brand newsletters with minimal time spent on research and drafting.

## Features

- **AI Research Agent**: Analyzes your source materials to identify trending topics, content gaps, and suggested angles
- **AI Writer Agent**: Creates newsletter drafts matching your voice and style with multiple subject line options
- **Voice Matching**: Paste a sample of your writing to help the AI match your tone
- **Length Options**: Choose between short (~500 words), medium (~1000 words), or deep-dive (~2000 words)
- **Review & Edit**: Built-in markdown editor for refining your newsletter
- **Easy Export**: Copy to clipboard or download as markdown file

## Tech Stack

- React 18 + TypeScript
- Vite for fast development and builds
- Tailwind CSS for styling
- localStorage for data persistence
- Claude API for AI agents (optional - works in demo mode without API key)

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build

```bash
npm run build
```

## Usage

1. **Login**: Enter your name and email to get started (stored locally)
2. **Create Project**: Click "New Newsletter" and give it a title
3. **Setup**: Add your source materials (URLs, notes) and a voice sample
4. **Research**: Run the AI research agent to analyze trends and gaps
5. **Write**: Generate a draft with subject line options
6. **Review & Export**: Edit and export your newsletter

## API Configuration

By default, the app runs in demo mode with sample AI outputs. To enable real AI-powered research and writing:

1. Click "API Settings" in the header
2. Enter your Anthropic API key
3. The app will now use Claude for research and writing

## Future Extensions (Planned)

- Real user accounts with cloud database
- Feedback chat to refine drafts
- Header image generation
- Direct publishing to Substack/Beehiiv/ConvertKit
- Multiple voice profiles per user

## License

MIT
