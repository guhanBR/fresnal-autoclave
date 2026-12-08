# FRESNAL AUTOCLAVE – LOGIC & HARD

A 2D top-down pixel-art puzzle-adventure game built with **Phaser 3**, **HTML5/CSS3**, **JavaScript**, and **Vite**.

## Story
You enter an abandoned industrial laboratory housing the **Fresnal Autoclave**, a central machine with four locked chambers. Solve pipe networks, switch sequences, pressure-balancing puzzles, and cryptic symbol ciphers to reactivate all four chambers and escape.

## Controls
- **Move**: `W`, `A`, `S`, `D` or Arrow Keys
- **Interact**: `E`
- **Pause**: `P`
- **Clue Log**: `L`
- **Puzzle Panels**: Mouse click (and `0–9`, `Backspace`, `Enter`, `Esc` for code/cipher panels)

## Mechanics
- **Energy Management**: Wrong switch sequences, failed codes, and chamber blowouts drain Energy. Reaching `0` Energy reboots the current chamber.

## Running Locally
```bash
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

## Scripts
- `npm run dev` — Start Vite development server
- `npm run build` — Build production bundle to `dist/`
- `npm run preview` — Preview production build
- `npm run test:puzzles` — Verify all four levels' puzzle solutions
