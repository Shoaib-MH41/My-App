# OctaLogic (Mizan-8) — میزان-۸ منطقی انجن

**OctaLogic (Mizan-8)** is a standalone, 100% offline Pure Symbolic Logic & Reasoning Engine with full Urdu (RTL) and English (LTR) support. It operates with zero external AI APIs, zero LLMs, zero network calls, and zero CDNs—evaluating statements purely through **8 Fundamental Laws of Nature & Logic**, **8-bit Bitwise Operations (`AND`, `OR`, `XOR`, `NOT`)**, and **4 Formal Composition Rules (Rules A–D)**.

---

## 1. Architecture Overview

| Layer | Files | Purpose |
| :--- | :--- | :--- |
| **Part 1 — Foundation** | `src/engine/laws.ts`, `src/types/octalogic.ts` | The 8 Fundamental Laws (`L1`–`L8`), 4 Composition Rules (`A`–`D`), Complementary Laws Table, and 8-bit bitwise math primitives |
| **Part 2 — Knowledge Base** | `src/data/rootDictionary.json`, `src/engine/dictionary.ts` | 300 embedded offline Urdu root words (+ English equivalents & inflected aliases) across 8 semantic categories (`motion`, `energy`, `connection`, `optics`, `synthesis`, `flow`, `quanta`, `logic`), persisted with user-learned words in `localStorage` |
| **Part 2 — Execution Pipeline** | `src/engine/logicEngine.ts` | 6 modular, pure symbolic functions: `tokenizeInput`, `lookupAndMorphology`, `combineSignatures`, `generateInferenceChain`, `generateCounterBalance`, `verifyLogicBalance` |
| **Part 2 — Interface Layer** | `src/components/*.tsx`, `src/App.tsx` | Dark-mode Circuit & Quantum Logic UI: 8-Law LED Switchboard, Octagonal Circuit SVG Visualizer, Bilingual Input Console, 4 Structured Output Cards, Dictionary Manager, and Bitwise Lab |

---

## 2. The 6 Engine Pipeline Functions

1. **`tokenizeInput(inputText)`**: Splits Urdu/English input, detects multi-word and single-word connectors (`کی وجہ سے`, `اس لیے`, `یا`, `اور`, `نہیں`, `because`, `therefore`, `or`, `not`), and preserves RTL ordering for Urdu.
2. **`lookupAndMorphology(tokens, dictionary)`**: Runs the Urdu/English morphological stemmer (`stemWord`), queries the 300-word embedded JSON dictionary for `{ word, root, signature, role }`, and flags unknown content words as `x (00000000)` with neighbor Bitwise `OR` deduction (Rule D).
3. **`combineSignatures(matchedTokens)`**: Combines active signatures using `OR` (additions), `XOR` (alternatives like `یا / or`), and `NOT` (negations), preserving `Cause / Mechanism / Effect` masks, scale (`Micro / Meso / Macro`), and Rule B opposition equilibrium.
4. **`generateInferenceChain(combined, matchedTokens)`**: Emits chained step-by-step proofs strictly ordered `Cause -> Mechanism -> Effect`, where every step explicitly references the previous step (`Step N-1`). Triggers Macro Emergent Collective logic when `L3 & L5` activate at Macro scale (Rule C).
5. **`generateCounterBalance(combined)`**: Uses the Complementary Laws Table (e.g., `L7 Quanta` against `L6 Flow`, `L4 Optics` against `L3 Wave`, `L8 Logic` for rumor verification) to compute the counter-balance 8-bit mask and final `=` equation.
6. **`verifyLogicBalance(rawText, matchedTokens, combined)`**: Audits statements for logical & physical contradictions:
   - **Effect without Cause** (Causality violation)
   - **Law 2 Conservation Violation** (output from zero input OR claiming energy vanished)
   - **Law 1 Action without Reaction** (force/action claimed with zero opposing reaction)
   - **Law 8 Direct Binary Contradiction** (`A = NOT A` without mediating `L4` or `L7`)
   - **Rule C Scale Fallacy** (equating Micro directly to Macro without `L3 & L5`)

---

## 3. Sample Outputs for the 3 Core Questions

### Sample 1: `"گرمی میں ٹائر کیوں پھٹتا ہے؟"`
- **Matched Roots**: `گرمی (01000000 · Cause)` + `ٹائر (10001100 · Mechanism)` + `پھٹتا -> پھٹنا (11000100 · Effect)`
- **Active 8-Bit Signal**: `11001100` (`0xCC` — `L1:Motion`, `L2:Energy`, `L5:Synthesis`, `L6:Flow`) | Scale: `Meso` | Polarity: `Positive`
- **Chained Inference (`Cause -> Mechanism -> Effect`)**:
  1. `Cause · L2 (Energy)`: `گرمی` supplies thermal energy (`A -> B`).
  2. `Mechanism · L6 (Flow)` *(chained from Step 1)*: Thermal energy inside `ٹائر` elevates internal pressure gradient (`1 -> 0`).
  3. `Mechanism · L5 (Synthesis)` *(chained from Step 2)*: Bounded vessel `ٹائر` traps expanding gas within its elastic structure (`A + B = C`).
  4. `Effect · L1 (Motion)` *(chained from Step 3)*: Exceeding structural inertia triggers mechanical rupture (`پھٹتا`) to restore equilibrium (`State = State`).
- **Final Equation & Counter-Balance (`=`)**:
  - `Cause(01000000) -> Mech(10001100) -> Effect(11000100) = Counter(00000011)`
  - **Solution**: Apply **Law 7 (Quanta / Pressure Limit & Valve Release)** to break continuous Law 6 pressure surge + **Law 8 (Logic Audit)** to verify safe PSI bounds before thermal expansion.

### Sample 2: `"معاشرے میں خوف اور افواہ کیسے پھیلتی ہے؟"`
- **Matched Roots**: `معاشرے -> معاشرہ (00101000 · Macro)` + `خوف (11100000 · Cause)` + `افواہ (00100101 · Mechanism)` + `پھیلتی -> پھیلنا (00100100 · Effect)`
- **Active 8-Bit Signal**: `11101101` (`0xED` — `L1, L2, L3, L5, L6, L8`) | **Scale: `Macro`** | **Rule C Emergent Triggered (`L3 & L5 @ Macro`)**
- **Chained Inference**:
  1. `Cause · L2 + L1 + L3`: `خوف` injects high-arousal emotional energy and initiates an inductive psychological wave (`A <-> B`).
  2. `Mechanism · L6 + L3 + L5 + L8` *(chained)*: `افواہ` flows along high-to-low certainty gradients across social bonds (`معاشرے`).
  3. `Effect · Rule C Macro Emergence` *(chained)*: At Macro scale, `L3 (Induction) & L5 (Synthesis)` couple into a self-amplifying collective panic cascade.
- **Final Equation & Counter-Balance (`=`)**:
  - `Counter-Balance = 00010011` (`L4:Optics` + `L7:Quanta` + `L8:Logic`)
  - **Solution**: **Law 4 (Optics)** to refract/redirect panic framing + **Law 7 (Quanta)** to pause & segment viral flow + **Law 8 (Logic)** to gate every rumor through binary proof (`IF 1 THEN Verified`).

### Sample 3: `"غصے کو منطقی طور پر کیسے روکا جائے؟"`
- **Matched Roots**: `غصے -> غصہ (11000100 · Cause)` + `منطقی -> منطق (00000001 · Mechanism)` + `روکا -> روکنا (10000010 · Effect · NOT)`
- **Active 8-Bit Signal**: `11000111` (`0xC7` — `L1, L2, L6, L7, L8`) | **Polarity: `Balanced Opposition (Rule B)`**
- **Opposition Equilibrium (Rule B)**:
  - `L6 (Flow/Pressure)` vs `L7 (Quanta/Barrier)` -> `Net 00000110`: Regulated stepped flow (breaking emotional surge into discrete breath/time intervals).
  - `L2 (Energy Surge)` vs `NOT + L7 (Restraint)` -> `Net 01000010`: Metering energy gradually instead of abrupt suppression.
- **Final Equation & Counter-Balance (`=`)**:
  - `Counter-Balance = 00001011` (`L5:Synthesis` + `L7:Quanta` + `L8:Logic`)
  - **Solution**: Apply **Law 7 (Pause/Steps)** to break momentum, **Law 5 (Constructive Channeling)** to redirect surplus energy, and **Law 8 (Binary Audit)** to verify triggers before reacting.

---

## 4. How to Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Start development server on port 3000
npm run dev

# 3. Build standalone offline production bundle (output in ./dist)
npm run build
```

---

## 5. How to Package as a Standalone Offline Android APK

Because **OctaLogic (Mizan-8)** uses zero network calls, zero external CDNs, and bundles the 300-word dictionary directly into `./dist`, it packages cleanly into an offline Android APK via **Capacitor**:

```bash
# 1. Build the production web bundle
npm run build

# 2. Install Capacitor core, CLI, and Android platform
npm install @capacitor/core
npm install -D @capacitor/cli @capacitor/android

# 3. Initialize Capacitor pointing at ./dist
npx cap init "OctaLogic Mizan-8" "org.octalogic.mizan8" --web-dir=dist

# 4. Add the Android native project and sync web assets
npx cap add android
npx cap sync android

# 5. Build a debug APK directly via Gradle (requires Android SDK & JDK 17+)
cd android && ./gradlew assembleDebug
# Output APK: android/app/build/outputs/apk/debug/app-debug.apk

# Or open in Android Studio to generate a signed release APK / AAB:
npx cap open android
```

No `INTERNET` permission is required for core engine execution, dictionary editing, or offline `localStorage` persistence.
