# CHOCOLATE RUSH — Game Foundation

**Stage:** 0 — concept and technical foundation  
**Status:** Pre-production; no gameplay implementation has started.

## 1. Game concept

**High concept:** A comic, physics-driven 3D slingshot adventure about Charlie, a lovable, enormously rotund chocolate obsessive, who launches himself through carefully staged obstacle courses in pursuit of the legendary Everbar.

**Player promise:** Every launch is a small slapstick story. Read the space, choose a pull, let go, then watch Charlie fly, swing, bounce, tumble, and improvise through a richly themed set. Recover, learn, and try again. Humor comes from physical comedy and character, not from treating Charlie's body as the joke; his obsession, courage, and surprisingly generous heart drive the comedy.

**Tone:** Bright, mischievous adventure with sincere relationships and a warm emotional payoff. The story begins as a selfish-seeming chase and ends with Charlie choosing what matters more than keeping the final chocolate for himself.

**Scope anchor:** A single-player, level-based campaign of 20 authored stages. Each stage has one clear main chocolate objective, optional collectible chocolate, limited launches, hazards, and a definite win/lose state. No extra modes or progression systems are assumed for the first release.

## 2. Cast and story

- **Charlie:** The hero. Big-hearted, theatrical, resilient, and utterly convinced the Everbar will complete his life. He is an active character, not a projectile: his pose, expression, and reactions sell each flight and landing. His arc is from “I want it all” to “the best things are shared.”
- **Pip:** A quick-witted, practical friend and travelling mechanic who built the giant slingshot. Pip offers short scene-setting lines and helps Charlie understand each new place. Pip is a companion, not a second playable character or a complex support system.
- **Madame Ganache:** The polished public face of the Everbar brand and Charlie's apparent ally. Her increasingly suspicious factory tour sets up the betrayal; she is motivated by control of the Everbar, not cartoon villainy for its own sake.
- **The Nougat Crew:** A small, recurring group of factory workers and little chocolate-guard automatons. They create readable, stage-specific obstacles and moments of comic personality; they do not require a broad enemy roster or combat system.

### Four chapters / 20-stage progression

The entries below are progression anchors, not finished scripts. Each stage has a distinct setting, physical problem, and primary objective. Individual dialogue, exact layouts, and tuning are later level-design work.

#### Chapter 1 — The Beginning of an Obsession

1. **The Wrapper on the Wind** — Country lane. Learn aiming and release; retrieve the chocolate wrapper that points toward the Everbar.
2. **Pudding Pastures** — Rolling orchard. Bounce over soft hay stacks and reach the chocolate tin beyond the fence.
3. **The Crumbly Bridge** — Old mill ravine. Swing from a hanging beam and cross a collapsing bridge to the chocolate parcel.
4. **Cocoa Creek** — Riverside. Ride a moving log, avoid the current and reach the chocolate on the far bank.
5. **The Great Slingshot Rally** — Village fair. Combine launch, bounce, and a moving platform to win the golden factory ticket.

#### Chapter 2 — The Chocolate Factory

6. **Welcome to Ganache Works** — Factory forecourt. Pass patrolling guards and reach the visitor chocolate kiosk.
7. **The Conveyor Conundrum** — Packing floor. Time a crossing over conveyor belts to collect the sealed chocolate box.
8. **Fudge Foundry** — Hot, glowing kitchen. Swing above cooling vats and land on the safe side by the chocolate mould.
9. **The Whipped-Cream Works** — Mixing hall. Use springy cream tanks to get above moving beaters and reach the sample bar.
10. **The Everbar Vault** — Security wing. Navigate shutters and guard patrols to touch the legendary Everbar; Madame Ganache's betrayal is revealed.

#### Chapter 3 — The Sweetest Betrayal

11. **Out Through the Loading Bay** — Factory escape. Flee the guards and reach a stolen chocolate shipment as the main goal.
12. **The Sugar Glasshouse** — Crystal greenhouse. Cross fragile sugar panes without falling to the chocolate seed-heart.
13. **Molasses Marsh** — Sticky lowlands. Escape slow terrain and avoid marsh creatures to reach a raft carrying chocolate.
14. **The Cracked Cocoa Cliffs** — Mountain pass. Chain swinging anchors across a gusty gap to recover the chocolate supply.
15. **The Nougat Crew's Stand** — Abandoned depot. Outwit the recurring crew's coordinated, non-lethal blockade and free their confiscated chocolate.

#### Chapter 4 — The Last Chocolate

16. **Midnight on the Cocoa Line** — Night train. Cross shifting carriages and avoid guards to reach the chocolate carriage.
17. **The Storm-Sweet Summit** — Alpine ascent. Use wind and bouncing snowbanks to reach the chocolate beacon.
18. **The Crumbling Cocoa Temple** — Ancient ruins. Swing past falling stonework to recover the ceremonial chocolate heart.
19. **The Last Slingshot** — Everbar citadel approach. Make a precision launch through the final defenses to reach the last intact bar.
20. **One Bar, Two Friends** — The summit. Survive one final physical set-piece and reach the Everbar. Charlie shares it with Pip, resolving the obsession with an earned, warm ending.

## 3. Core play and rules

1. **Read:** The side-on camera frames the slingshot, a traversable route, the main chocolate goal, and the most important hazards. Brief prompts teach a new interaction only when needed.
2. **Aim:** Drag Charlie back from the slingshot anchor. A restrained trajectory preview can help communicate direction and power; it must not reveal a route-solving autopilot.
3. **Launch:** Releasing converts pull distance and direction into a tuned impulse. Charlie becomes a fully simulated dynamic body.
4. **React:** Charlie collides with the authored environment and may tumble, swing from designated grab points, or bounce from springy surfaces. Animation follows physical motion rather than replacing it.
5. **Recover or fail:** A safe landing, purposeful interaction, or reaching the goal can end the run. Falling out of the playable bounds, becoming irrecoverably stuck, or exhausting attempts ends it in defeat. A clear reset returns to the stage start.
6. **Complete:** Touch/reach the main objective to win the level. Optional chocolate rewards exploration but never substitutes for the goal. Evaluate a pars target after the first physics prototype; do not lock a score economy yet.

**Initial campaign rule proposal (to validate in a prototype):** three launches per stage. A launch is spent when the player releases the sling; menu pauses and resets do not silently consume extra attempts. Defeat occurs at zero remaining launches if the objective is not complete. A simple per-level retry is preferred over lives shared across the campaign. This is a tunable starting point, not a permanent design commitment.

**Enemy scope:** Enemies are hazards with legible, limited patterns (for example, walking a short patrol route or guarding a doorway). The first game needs avoidance and physical interaction, not a dedicated combat system. Any attack/defeat behavior must prove necessary in a later stage before it is added.

## 4. Physics and movement architecture

### Proposed model

- Use **Three.js** for rendering and **cannon-es** for rigid-body simulation, subject to confirming dependency install and browser compatibility in Stage 1.
- Use a side-view 3D world: horizontal travel is X, vertical is Y, and depth is Z. Camera and level art preserve a strong side silhouette. Character motion is primarily constrained to a narrow depth lane; selected authored set pieces can use depth deliberately. This keeps aiming and collision reads clear without making environments flat.
- Charlie is a dynamic rigid body with a tuned, approximately rounded collision shape (likely a compound body after testing), mass/inertia appropriate for a heavy but controllable hero, and conservative collision materials. Avoid a detailed skinned mesh as the collision shape.
- Apply a fixed-step physics update with an accumulator and bounded catch-up steps. Render interpolation keeps visuals smooth. Define collision groups for Charlie, static/dynamic scenery, sensors, hazards, and enemies.
- Sling release applies an impulse calculated from a clamped pull vector and authored power curve. Clamp pull distance and launch speed; separate aim assist from physics. No forces should be applied each render frame.
- Static terrain uses simple authored colliders. Moving platforms and obstacles use kinematic or dynamic bodies as appropriate. Bouncy, sticky, and slippery behavior should be a small set of explicit material/contact presets, not ad hoc per-frame hacks.
- Swinging uses designated anchor points and a constrained joint/rope behavior. Test the available cannon-es constraint behavior in isolation before committing to a specific joint implementation. Reset/detach safely on release, collision, death, or scene unload.
- Hazards and goals use sensor volumes where physical blocking is not intended. Define deterministic event priorities when Charlie touches a goal and a hazard on the same simulation step.
- Character animation is presentation driven by physics state: airborne pose, spin/tumble, impact anticipation/reaction, swinging, and recovery. Animation must not teleport or override the authoritative body transform except for explicit, tested recovery transitions.

### Module boundaries (proposed)

Keep boundaries explicit and use small interfaces so engine choices can be revisited without rewriting game rules:

- `rendering/` — Three.js renderer, camera, lighting, environment presentation, render interpolation.
- `physics/` — world construction, fixed-step loop, body/collider factories, materials, queries, collision event normalization.
- `character/` — Charlie body setup, launch input, movement/attachment state, animation presentation.
- `gameplay/` — run state, attempts, win/lose rules, hazard and collectible handling.
- `levels/` — validated level data, loader, scene assembly, per-level environment and objective references.
- `ui/` — menus, aim/launch feedback, attempt count, objective and result screens.
- `audio/` — later isolated sound/music triggers, not coupled to physics internals.

Game state should be explicit (`ready`, `aiming`, `airborne`, `attached`, `recovering`, `won`, `lost`, `paused`). Physics reports normalized events; gameplay interprets them. UI observes gameplay state and issues player intents, but does not own physics or level rules.

## 5. Level and objective architecture

Represent authored stages as data plus reusable runtime systems, not 20 copies of game logic. A level definition should identify: stable ID and chapter, environment/asset references, spawn and sling anchor, camera framing, bounds, static and moving obstacle placements, hazard/sensor definitions, enemy path/pattern parameters, optional collectible placements, main objective target, attempt budget, and reset behavior. Keep values inspectable and validate references and ranges before loading.

Use small typed concepts: `LevelDefinition`, `ObstacleDefinition`, `HazardDefinition`, `EnemyDefinition`, `CollectibleDefinition`, and `ObjectiveDefinition`. The objective is singular and required; collectibles are optional. Level-specific storytelling can be attached as short intro/outro beats without placing narrative logic inside the physics system. Provide a level reset path that clears bodies, contacts, timers, subscriptions, and transient effects before rebuilding.

The data schema, serialization format, and whether levels are built in code or an editor are deliberately **not** locked yet. Start with a small, typed in-repository representation for the prototype, then choose a content pipeline only after testing how level authors need to iterate.

## 6. Visual and audio direction

**Art target:** premium, stylized 3D with tactile realism—rounded, expressive character work; physically based chocolate, foil, sugar, glass, wood, metal, cream, and fabric; rich indirect-feeling light; clear silhouettes; layered environments; and composed camera shots. Materials should look delicious without obscuring gameplay. Palette evolves from sunlit countryside, to warm industrial candy colors, to cooler betrayal/escape scenes, then a luminous, intimate finale.

**Character:** expressive face and brows, readable hand/foot silhouettes, cloth and hair details suited to close framing. Build Charlie's shape and rig for comedy and acting. Use authored animation for personality layered over physics-led body motion. Supporting characters share a coherent material and scale language.

**Environment:** strong foreground/midground/background depth, deliberate Z-parallax, cinematic lighting with readable gameplay values, restrained particles, and distinctive chapter motifs. Hazard edges and interactive objects need color/value contrast. Do not rely on color alone for critical cues.

**Production reality:** “polished detailed 3D” is the target, not a promise that the current repository already contains assets or that one renderer feature guarantees it. Begin with temporary blockout geometry only in the physics prototype; replace it with reviewed, cohesive models/materials/lighting before calling a stage production-ready. Prefer optimized GLB assets, texture atlases where useful, level-of-detail/culling, and measured draw/physics budgets. Sound should emphasize elastic launches, satisfying impacts, chocolate pickups, and Charlie's expressive reactions; music supports the emotional chapter arc.

## 7. Environment capability and constraints

Inspected this repository on 2026-12-30:

- The repository currently contains project/bootstrap metadata and scripts, but no game source tree, package manifest, installed Three.js/Cannon-es dependencies, level content, or game assets. There is no existing gameplay to preserve or extend.
- Available locally: Node.js **v24.24.0**, npm **11.21.3**, system Chromium, and `playwright-cli`. This is sufficient to begin a browser-based JavaScript/TypeScript prototype and automate browser checks after a project scaffold and dependencies are added.
- Three.js and cannon-es are not currently installed in the repository. Their use is a technically reasonable proposal, not yet verified by an install/build/browser smoke test. Stage 1 must establish the package/toolchain and confirm versions, module loading, renderer, and physics behavior.
- Chromium availability makes visual verification practical. The local capture guidance specifies headed Chromium with SwiftShader; treat that as CPU software rendering, not evidence of hardware GPU performance. Benchmark on target hardware before setting final visual budgets.
- No art pipeline, source assets, audio assets, backend, save system, or editor is present. The first campaign should be designed to run locally without a service dependency. Production asset acquisition and licensing need an explicit review.
- The exact deployment target, browser/device minimums, build system, language, and content-authoring tool remain open pending the first scaffold and runtime test. Proposed default: browser-first project, modern JavaScript/TypeScript modules, desktop controls first; validate mobile and other platforms separately.

## 8. Staged development roadmap

Each stage is implemented and verified separately; do not advance by quietly accumulating untested systems.

0. **Foundation (this stage):** agree on the creative brief, campaign shape, boundaries, assumptions, open decisions, and quality bar. No gameplay implementation.
1. **Runtime proof:** add a minimal project scaffold; install and pin Three.js/cannon-es; render one scene; step one body with fixed timestep; verify browser load, cleanup, and capture workflow. No campaign systems.
2. **Slingshot feel prototype:** one test space, Charlie proxy, pull/aim/release, attempts and reset. Tune impulse, camera, collision shape, and input. Verify repeatability and graceful failure.
3. **Physics interaction slice:** add one swinging anchor, one bounce surface, a few obstacle types, and a hazard. Verify state transitions, event ordering, reset cleanup, and animation hooks.
4. **Playable vertical slice:** build one representative polished level with main objective, optional chocolate, limited attempts, UI, basic audio, one simple enemy pattern, and actual win/defeat/retry. Test on target browsers/devices and validate performance.
5. **Content pipeline and campaign production:** settle level schema/editor needs based on the slice; produce and review 20 stages chapter by chapter with unique objectives, visual storytelling, and fair difficulty progression.
6. **Polish and release readiness:** cohesive final assets, animation/audio pass, accessibility/readability, performance, browser/device QA, bug fixing, and release packaging.

**Quality gates:** each stage has a reproducible browser test/checklist and an agreed pass condition. Physics tuning is playtested rather than inferred from code. A stage is not “done” if it merely loads: verify its actual gameplay state, reset path, and visible result in-browser.

## 9. Decisions intentionally left open

- Exact engine dependency versions and JavaScript vs TypeScript, pending Stage 1 install/build proof.
- Whether depth is strictly locked or selectively available in set pieces, pending a camera/aim prototype.
- Exact Charlie collider composition, swing constraint, contact tuning, and attempt count, pending hands-on tests.
- Target platform minimums, renderer quality settings, performance budget, and asset pipeline, pending runtime and target-device measurements.
- Scoring/rating and save/unlock rules; omitted until the core level loop proves fun.

These are reversible proposals, not irreversible commitments. The next instruction can select one stage or decision; the current project intentionally stops before implementation.
