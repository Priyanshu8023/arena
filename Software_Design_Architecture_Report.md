# 3. Software Design Architecture

## 3.1 System Overview
The system is divided into the following components:

### 1. Core Game Engine (`Engine.ts`, `Physics.ts`, `Arena.ts`)
- Manages the main game loop running at a fixed 60 FPS timestep. 
- Orchestrates updates for the player, enemy, physics, and particle systems. 
- Handles round lifecycle, collision detection, and distance calculations using 2D physics.

### 2. Game Entities (`Player.ts`, `Enemy.ts`)
- Defines the Player and Enemy structures, tracking properties such as health, speed, damage, and action cooldowns. 
- Handles attack, defend, and dodge mechanics with distance and radius-based bounding checks.
- Manages combat states and invincible frames for dodge mechanics.

### 3. Reinforcement Learning AI Module (`QLearning.ts`, `StateManager.ts`, `RewardCalculator.ts`)
- Implements tabular Q-Learning for adversarial decision making in real-time. 
- Maintains a Q-table mapping discretized states (distance to player, relative direction, health pools, cooldowns) to potential actions. 
- Uses an **ε-greedy policy** for Action Selection, balancing exploration (random actions) and exploitation (choosing the maximum Q-value). 
- Relies on the Bellman equation to continuously update expected future rewards based on immediate outcomes.

### 4. Reward System
- Calculates immediate rewards dynamically based on the game state and recent combat events. 
- Awards positive values for successfully hitting the player, defending effectively, or winning a round. 
- Applies negative penalties for taking damage, missing attacks out of range, or losing a round.

### 5. AI Analytics Dashboard
- Provides real-time visualization of the AI's internal state and learning progress. 
- Displays key metrics such as Episode Rewards, Win Rates, Epsilon Decay, Learning Rate, and current Q-values via interactive charts.

### 6. Rendering Module (`Renderer.ts`, React Components)
- Renders the continuous 2D arena, player avatars, and dynamic combat particles (hits) using HTML5 Canvas rendering. 
- Seamlessly integrates the Next.js React UI overlay, establishing a visually striking neon-themed cyberpunk aesthetic.


## 3.2 Architecture Flow

The system is built using a modular architecture, separating the React-based graphical user interface from the core TypeScript game engine and the Reinforcement Learning module.

```mermaid
flowchart TD
    A[User Input / AI Action Selection] --> B[Game Loop - Fixed Timestep]
    B --> C[Game Logic - Combat Resolution, Physics, Movement]
    C --> D[State Snapshot & Reward Calculation]
    D --> E[AI Module - Q-Learning Bellman Update]
    E --> F[Rendering Module - Update Canvas & Dashboard]
```

```text
+---------------------------------------------------------+
|                  USER INTERFACE (Next.js/React)         |
|  - Renders Canvas & AI Metrics Dashboard                |
|  - Captures Keyboard Input Events                       |
+---------------------------+-----------------------------+
                               |
                               v
+---------------------------+-----------------------------+
|                MAIN ENGINE (Engine.ts)                  |
|  - Manages the Game Loop (60 FPS Fixed)                 |
|  - Triggers AI Move or Processes Human Input            |
|  - Resolves Combat and Applies Damage                   |
+------+-------------------------------------------+------+
       |                                           |
       v                                           v
+------+----------------------+  +-----------------+------+
|   GAME STATE (Entities)     |  |     AI ENGINE (ai/)    |
| - Updates Player/Enemy Pos  |  | - Q-Learning Algorithm |
| - Validates Collisions      |  | - Reward Calculation   |
| - Round Timers & Health     |  | - State Discretization |
+-----------------------------+  +------------------------+
```


## 3.3 Key Design Features
- Modular design separating React UI components, the core game engine, and the AI logic. 
- Implementation of an interactive, continuous-space 2D combat environment. 
- Adaptive decision-making using Q-Learning with a dynamic ε-greedy policy. 
- Advanced reward shaping mechanism based on specific combat events and positional advantage. 
- Built-in training controls, allowing users to accelerate simulation time (up to 20x) or observe the AI at standard speeds.


# 4. Test Cases

| Test Case ID | Description | Input | Expected Output |
| --- | --- | --- | --- |
| **TC1** | Valid player movement | Keyboard input (W, A, S, D) | Player entity moves in the corresponding direction seamlessly |
| **TC2** | Valid player attack | Spacebar pressed in range | Enemy takes damage, hit particles spawn, AI is penalized |
| **TC3** | AI exploration vs exploitation | Episode starts with high ε | AI takes random exploratory actions |
| **TC4** | AI Bellman update | AI hits player or gets hit | Q-table values update correctly based on calculated reward |
| **TC5** | Round termination | Player or Enemy health drops to 0 | Round ends, winner is declared, snapshot sent to AI |
| **TC6** | AI dashboard updates | State/Action changes during round | Charts and metric counters update in real-time |
| **TC7** | Model saving | Click 'Save Model' button | Current Q-table and hyperparams saved to localStorage |
| **TC8** | Application rendering | User loads the Next.js page | Neon-themed cyberpunk interface and canvas display perfectly |


# 5. Test Results

| Test Case ID | Result | Status |
| --- | --- | --- |
| **TC1** | Player movement resolves correctly via physics engine | ✅ Passed |
| **TC2** | Attacks register accurately and apply damage/particles | ✅ Passed |
| **TC3** | High epsilon successfully triggers exploratory actions | ✅ Passed |
| **TC4** | Q-table updates properly reflect positive/negative rewards | ✅ Passed |
| **TC5** | Rounds reset automatically upon death or timeout | ✅ Passed |
| **TC6** | Real-time charts reflect AI learning progress | ✅ Passed |
| **TC7** | Models successfully save and load from local storage | ✅ Passed |
| **TC8** | Application UI and Canvas render optimally | ✅ Passed |


# 6. Code Link
**Github:** [Link to your local/remote repository]


# 7. Conclusion
This project successfully demonstrates the implementation of a Reinforcement Learning AI agent integrated into an interactive real-time 2D game. The tabular Q-Learning algorithm enables the AI enemy to continuously adapt its strategy based on player actions. The custom-built reward system ensures the agent iteratively discovers optimal combat behaviors.

The project showcases key AI concepts such as: 
- Reinforcement Learning in continuous environments 
- State space discretization 
- Q-value visualization and algorithmic metric tracking
- Real-time physics and game loop orchestration

Overall, the system provides an engaging cyberpunk-themed arena that illustrates the tangible evolution of an AI agent as it learns to fight an unpredictable human player.
