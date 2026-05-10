# How CodeQuest AI Works

CodeQuest AI is a dynamic web-based arena where a user (the player) fights against an **Adaptive AI Enemy**. What makes the project unique is that the enemy does not run on hardcoded behavior trees or simple "if-this-then-that" scripts. Instead, it utilizes **Reinforcement Learning (Q-Learning)** to actively monitor how you play, update its strategy in real-time, and punish your weaknesses.

Here is a comprehensive breakdown of how the entire system operates under the hood.

---

## 1. Project Architecture overview

The application is built using a modern React stack:
- **Next.js (App Router)**: Handles routing between the Landing Page (`/`) and the Play Area (`/play`).
- **React**: Manages the UI state, user controls, and dynamic charts.
- **HTML5 Canvas**: Handles rendering the game loop, character models, particles, and hitboxes at 60 FPS.
- **TypeScript**: Ensures type safety across complex game engine logic and matrix mathematics.
- **Tailwind CSS**: Powers the responsive layout, neon cyberpunk colors, glassmorphism UI, and smooth CSS animations.

The source code is divided into four main domains:
1. `src/app/` (Routing & Views)
2. `src/components/` (React UI)
3. `src/game/` (Core Game Engine)
4. `src/ai/` (Reinforcement Learning Brain)

---

## 2. The Core Game Engine (`src/game/`)

The Game Engine operates completely independently of React. It runs a traditional `requestAnimationFrame` loop.

### The Engine (`Engine.ts`)
The `GameEngine` acts as the orchestrator. Every 16.6ms (60 FPS), the engine runs a `tick`:
1. It reads the latest Player input (from keyboard events).
2. It asks the AI Controller what the Enemy should do.
3. It updates the position, stamina, cooldowns, and health of both the Player and the Enemy.
4. It resolves collisions (e.g., did an attack connect?).
5. It triggers the `Renderer.ts` to draw everything to the Canvas.

### Combat Mechanics (`Player.ts` & `Enemy.ts`)
Both entities share similar stats (Health, Max Health, Stamina, Movement Speed, Cooldowns). 
- To give the AI an organic ~60% win rate against a standard player, its base mechanics are slightly buffed: It possesses `115` health (compared to the player's `100`) and deals `14` damage (compared to the player's `12`).

---

## 3. The Reinforcement Learning Brain (`src/ai/`)

This is where the magic happens. The AI learns using an algorithm called **Q-Learning**, a type of Reinforcement Learning where an agent learns the value of taking a specific action in a specific state.

### State Manager (`StateManager.ts`)
For an AI to learn, it must understand what is happening. The State Manager takes the chaotic, continuous game world (where pixels and coordinates are floats) and **discretizes** it into a manageable format:
- **Distance to Player**: `CLOSE`, `MID`, `FAR`
- **Player Health**: `HIGH`, `LOW`
- **Enemy Health**: `HIGH`, `LOW`
- **Player Action**: Are they currently `attacking`, `defending`, or `idle`?

These discrete chunks are combined into a single "State Key" (e.g., `MID_HIGH_LOW_attacking`).

### Q-Table (`QTable.ts`)
The Q-Table is essentially the AI's "brain" matrix. It maps **States** to **Actions**. 
When the AI finds itself in state `MID_HIGH_LOW_attacking`, it looks up the row for that state. The row contains a score (Q-Value) for every possible action (`move_toward`, `attack`, `dodge`, etc.). It will generally pick the action with the highest score.

### Reward Calculator (`RewardCalculator.ts`)
How do those Q-Values increase or decrease? By receiving Rewards or Penalties after an action occurs!
- **Positive Rewards**: Hitting the player (`+150`), successfully dodging an attack (`+40`), winning the round (`+500`).
- **Negative Penalties**: Getting hit by the player (`-30`), missing an attack (`-2`).

When an action yields a reward, the Bellman Equation is used to update the Q-Table, telling the AI: *"That was a good move. Do it more often next time you are in this state."*

### The AI Controller (`AIController.ts`)
The Controller glues the AI components together. 
1. **Observe**: Looks at the current Game State.
2. **Decide**: Uses the **Epsilon-Greedy** strategy. 
   - A variable `epsilon` (ε) starts at `1.0` (100% random actions). The AI flails around to explore what works. 
   - Over time, ε decays to `0.05`. The AI stops acting randomly and starts *exploiting* the highest-value moves in its Q-Table.
3. **Act**: Executes the chosen action in the Game Engine.
4. **Learn**: Observes the Reward resulting from that action and updates the Q-Table.

*(Note: We also added "Human-like Heuristics" to the Controller so the AI knows to force an attack if the player stands still, making it feel more organic rather than purely mathematical).*

---

## 4. The Telemetry & UI (`src/components/`)

While the game runs on an HTML5 canvas, Next.js renders a highly polished React UI around it.

### AIDashboard (`AIDashboard.tsx`)
Because Q-Tables are invisible to the naked eye, the AI Dashboard extracts the data and visualizes it using `Recharts`:
- **Overview**: Shows Win Rate, Q-Table memory size, and a live breakdown of the human player's detected playstyle (e.g., "Aggressive" if the player spams attack).
- **Line Charts**: Graphs the moving average of rewards and the decay of Epsilon over time.
- **Combat Log**: Real-time ticker showing exactly what rewards the AI is receiving frame-by-frame.

### Control Panel (`ControlPanel.tsx`)
Allows you to pause the game, wipe the AI's memory, or put the game into **Training Mode**. Training Mode dramatically speeds up the engine clock, letting the AI fight a simulated dummy player thousands of times a minute to build up its Q-Table before fighting you.

---

### Summary
When you play CodeQuest AI, you are fighting a mathematical matrix that is constantly calculating the probability of hurting you based on your exact distance, health, and current movement. Every time you hit it, you are unintentionally teaching it how to dodge your exact playstyle.
