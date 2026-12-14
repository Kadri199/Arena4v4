# ARENA4V4

A browser-first competitive first-person shooter project. This repository is intentionally separate from all other projects.

## Current build — 0.2.0
- First-person camera and mouse-look controls
- Mobile touch look, virtual movement stick, fire and reload controls
- Industrial combat-training environment built with Three.js
- First-person assault-rifle view model, recoil and muzzle flash
- Tactical combatants with patrol/reposition behavior, incoming fire, damage feedback and respawns\n- Hit detection, headshots, scoring and kill feedback
- Responsive HUD and pause/menu flow
- Performance-aware renderer settings for touch devices

## Run
Open the project through a local static web server (ES modules require HTTP):
- VS Code Live Server, or
- `python -m http.server 8000`

Then visit `http://localhost:8000`.

GitHub Pages can host the client. In repository Settings → Pages, choose **GitHub Actions** as the build and deployment source. The included workflow checks JavaScript syntax and deploys the site after each successful push to `main`.

## Controls
- WASD: move
- Mouse: aim
- Left mouse: fire
- R: reload
- Shift: sprint
- Esc: pause
- Mobile: left virtual stick to move, drag the right side to aim, on-screen fire/reload/run

## Roadmap
1. Visual and weapon handling polish, real optimized character assets
2. Networked 4v4 authoritative matches
3. Team systems, matchmaking, private rooms and anti-cheat protections
4. Tournament brackets, player profiles, match history and rankings
5. Device-specific graphics presets and performance testing

**Important:** This build is a local combat-training prototype. Online multiplayer and tournament services are not implemented yet; they require a dedicated authoritative game server and persistent database.
