# AGENTS.md, geometry_ts

Read this file before modifying the repository.

## Scope

This repository publishes the renderer-neutral `@spacexr/geometry` TypeScript package. It owns Cartesian coordinates, quaternions, 4x4 matrices and poses in a hierarchy. It must not depend on Babylon.js, Three.js, 3D Tiles, a graph package or application event systems. It has no runtime dependency.

## Conventions

- Prefix every TypeScript interface with an uppercase `I`.
- Data is plain: interfaces and arrays, no class to instantiate. Behaviour is free functions, grouped in one module per type and exported as a namespace.
- `ICartesian3` stays structurally identical to the one of `@spacexr/geodesy`. Do not add a member to it.
- Document every public type, property and function with TSDoc/JSDoc.
- State angular units, handedness and multiplication order explicitly. The conventions are listed once in the README and each one has a test.
- Every function that produces a value takes an optional output target and must be correct when the target is one of its operands.
- Keep calculations allocation-free when a caller supplies a target object.
- A function that moves an item assigns a new position object. It never mutates the position in place.
- Never use the em dash character.

## Verification

Run `npm run check` before handing changes back. It formats, lints, type checks, tests, builds and generates the TypeDoc API documentation.
