# Contributing to Historical Scene Builder

Thank you for your interest in contributing! This guide will help you get started.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/YOUR_USERNAME/Scenebuilder.git`
3. Install dependencies: `npm install`
4. Start the dev server: `npm run dev`
5. Create a feature branch: `git checkout -b feature/your-feature-name`

## Development Guidelines

### Code Style
- All styling is done via **inline JS objects** — do not add CSS files, Tailwind, or styled-components
- Use the `useTheme()` hook to access theme colors (`t`) and density config (`d`)
- Never hardcode color values — always reference theme tokens
- Use React hooks only — no class components

### Historical Accuracy
- When adding new eras or scene elements, include source references
- Date ranges should follow the format: "Start–End CE/BCE"
- Element descriptions should be factual and educational

### Commit Messages
- Use clear, descriptive messages summarizing the "why"
- Prefix with type: `feat:`, `fix:`, `docs:`, `style:`, `refactor:`

## Submitting Changes

1. Ensure `npm run build` passes
2. Ensure `npm run lint` passes
3. Push your branch and open a Pull Request
4. Fill out the PR template completely
5. Wait for review

## Reporting Issues

Use the appropriate issue template:
- **Bug Report** — for bugs and errors
- **Feature Request** — for new features
- **Historical Era Request** — for new time periods and content
