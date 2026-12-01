# Agent Arcade — Launch Video Spec (Option A: The Split-Screen Relief)

GOAL:    Make any developer feel the relief of turning dead AI wait time into a sharp 30-second brain break that snaps back the instant results arrive.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps
TIME:    28 s x 30 fps = 840 frames (6 scenes in compositions/, mounted in index.html)
LOOK:    IDE World: #0d1117 editor ground, #161b22 chrome, #30363d 1px hairlines, #e6edf3 ink;
         Arcade World: #070913 surface, #131a33 elevated tiles, #06b6d4 cyan (rationed to active focus & CTA), #8b5cf6 purple (brand mark & active streak), #10b981 emerald (completion);
         Display face: Inter / system-ui 800 weight, 76 px (-0.03em tracking);
         UI & Numerals: Inter 600 + JetBrains Mono / ui-monospace 700, 28–56 px, tabular-nums;
         Shadow: 0 24px 64px rgba(0, 0, 0, 0.65).
OBJECTS: Real VS Code editor pane with syntax-highlighted TypeScript, Copilot Chat sidebar with live thinking spinner, bottom status bar with "Agent Arcade" pill, split-pane Agent Arcade webview (Speed Math Duel + Math Maze + Neon Snake), and the "Your AI finished thinking!" modal dialog with "Go to Results" button + oversized 56 px cursor.
MOTION:  enter = power3.out (14 frames / 0.46 s);
         move = power2.inOut (16 frames / 0.53 s);
         exit = power2.in (10 frames / 0.33 s);
         pop = back.out(1.4) (12 frames / 0.40 s).
         One hero move per shot; secondary elements follow 4–5 frames later.
SHOTS:
  1. Hook (0–90 f / 0–3 s): VS Code editor fills 88% of frame; cursor clicks Send in Copilot Chat -> "Thinking..." spinner activates; status bar "Agent Arcade" pulses cyan. Handoff: split-pane slides open from right.
  2. Tension & Reveal (90–210 f / 3–7 s): Distraction phone notification peeks & gets dismissed; title "Agent Arcade" lands at 76 px as the split-pane expands to 55% width. Handoff: camera pushes into the Brain Training stage.
  3. Proof 1 — Speed Math Duel (210–390 f / 7–13 s): Real Speed Math Duel card fills 70% of frame; "17 × 6" -> "102" typed on keypad, streak climbs 1x -> 3x, ELO ticks 1200 -> 1218. Handoff: swipe-transition to Math Maze & Neon Snake.
  4. Proof 2 — Math Maze & Neon Snake (390–570 f / 13–19 s): Split-beat showcase: Math Maze path steps "+5 -> ×2 -> GOAL 24" (13–16 s), then Neon Snake glides across cyber grid eating cyan orb (16–19 s). Handoff: emerald completion signal interrupts cleanly.
  5. Payoff — "Your AI finished thinking!" (570–720 f / 19–24 s): Game auto-pauses; native modal pops in over the Brain Training board: "Your AI finished thinking!" + "Go to Results" & "Keep Playing". Cursor enters from bottom-right and clicks "Go to Results" at f 690 -> Arcade pane collapses back to reveal completed Copilot answer. Handoff: clean cut to Claim.
  6. Claim & End Card (720–840 f / 24–28 s): "Your AI is coding. Your brain doesn't have to wait." holds 24–25.8 s; cursor clicks centered Agent Arcade mark -> cyan/purple fill sweeps through mark -> wordmark & "VS Code + Antigravity IDE" CTA hold to f 840.
BANNED:  Empty dark void with tiny floating cards; generic glow/particles; 3-cards-in-a-row layout; docked corner logo; text shrinking below 26 px; titles drifting after landing.
QA:      Check frames 15 (Copilot thinking), 120 (Reveal + split pane), 270 (Speed Math Duel active), 450 (Math Maze), 510 (Neon Snake), 630 ("Your AI finished thinking!" modal), 750 (Claim), 810 (End card lockup).
