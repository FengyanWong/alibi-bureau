# Alibi Bureau

A master tape disappears during the last broadcast at Wren Radio in 1978. Interview five suspects, compare the station records, and decide whose alibi falls apart. To close the case you must name the culprit and cite enough evidence to rule out everyone else.

## Play

Open **[dist/index.html](dist/index.html)** in a browser after downloading or cloning this repository. The game runs offline. Your notes, deduction grid, and progress are saved in the browser when local storage is available.

Start with *The Last Broadcast*. The case archive also contains 1,000 numbered mysteries across eight additional settings. Enter a seed to return to the same puzzle. After filing an accusation, you can read the deduction step by step.

## Verify the mysteries

Run the following command from the repository root with Node.js. No package installation is required.

```sh
node verify.cjs
```

The verifier compares the game solver with an independent enumeration of the 120 possible ways to assign five suspects to five rooms. It checks that each generated case has a unique culprit, replays from its seed, and requires at least three exhibits to prove. It also checks the two valid four-exhibit proofs for the opening case.

The authored mystery lives in [story.js](dist/story.js). The generator, solver, and evidence checker live in [engine.js](dist/engine.js). Reading either file can reveal solutions.
