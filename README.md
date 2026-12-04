[![npm](https://img.shields.io/npm/v/@spacexr/geometry)](https://www.npmjs.com/package/@spacexr/geometry)
[![CI](https://github.com/pandaGaume/geometry_ts/actions/workflows/ci.yml/badge.svg)](https://github.com/pandaGaume/geometry_ts/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

# @spacexr/geometry

Renderer-neutral TypeScript primitives for Cartesian coordinates, quaternions, 4x4 matrices and poses in a hierarchy.

The package is the geometry counterpart of [`@spacexr/geodesy`](https://github.com/pandaGaume/geodesy_ts): plain data, pure functions, no class to instantiate, no renderer, DOM or application dependency. It is written to serve SpaceXR and anything that only needs to place items in space, such as the nodes of a graph.

## Design goals

- plain-data types: a coordinate is `{ x, y, z }`, a quaternion is `{ x, y, z, w }`, a matrix is 16 numbers;
- one `ICartesian3`, structurally identical to the one of `@spacexr/geodesy`, so values cross packages without conversion and without a dependency;
- free functions grouped by namespace (`cartesian3`, `quaternion`, `matrix4`, `pose`), tree-shakeable;
- optional output targets for allocation-free hot paths, safe when the target is one of the operands;
- one set of conventions, stated once and tested;
- explicit radian APIs;
- JSDoc-compatible TSDoc on every public API.

## Installation

```bash
npm install @spacexr/geometry
```

The package is ESM and requires Node.js 20.11 or later when used directly in Node.js. Its runtime code has no external dependency.

## Conventions

| Subject          | Convention                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------- |
| Handedness       | right-handed: a positive angle turns counter-clockwise when the axis points toward the observer          |
| Quaternion       | Hamilton, `w` is the scalar part, identity is `(0, 0, 0, 1)`; `multiply(a, b)` applies `b` first         |
| Matrix layout    | 16 numbers in column-major order: row `r`, column `c` is at index `c * 4 + r`; translation at 12, 13, 14 |
| Vectors          | columns: a point is transformed as `M * p`; `multiply(a, b)` applies `b` first                           |
| Local pose       | `T(position) * R(orientation) * S(scale)`: scale first, then rotation, then translation                  |
| Hierarchy        | `world = parentWorld * local`; an item without parent is in the world frame                              |
| Yaw, pitch, roll | roll around X, pitch around Y, yaw around Z, applied in that order around fixed axes: `qz * qy * qx`     |
| Angles           | radians                                                                                                  |
| Units            | none attached: a coordinate is in the unit and the frame of the system that produced it                  |

## Usage

```ts
import { cartesian3, matrix4, pose, quaternion } from "@spacexr/geometry";
import type { IPosed } from "@spacexr/geometry";

const base: IPosed = {
    position: { x: 10, y: 0, z: 0 },
    orientation: quaternion.fromAxisAngleRadians({ x: 0, y: 0, z: 1 }, Math.PI / 2),
};
const arm: IPosed = { position: { x: 1, y: 0, z: 0 }, parent: base };

pose.worldPosition(arm); // { x: 10, y: 1, z: 0 }
pose.worldMatrix(arm); // Float64Array(16), column-major

// Allocation-free: pass the outputs.
const world = matrix4.create();
const point = cartesian3.create();
pose.worldMatrix(arm, world);
matrix4.transformPoint(world, { x: 0, y: 0, z: 1 }, point);
```

Each namespace is also a subpath: `@spacexr/geometry/cartesian3`, `/quaternion`, `/matrix4`, `/pose`.

## Poses and graph nodes

`IPose` is three optional members, `position`, `orientation` and `scale`. `IPosed` adds an optional `parent`. Both are structural: an object satisfies them by its shape, whatever its class.

A node of [`@cyanmycelium/graph-core`](https://github.com/pandaGaume/graph-core) carries an optional `position` typed `ICartesian3` and a `parent` derived from its `Child` relation, so it is an `IPosed` as it is. Neither package depends on the other:

```ts
import { GraphNode } from "@cyanmycelium/graph-core";
import { pose } from "@spacexr/geometry";

const root = new GraphNode(null, null, { x: 10, y: 0, z: 0 });
const node = new GraphNode();
node.parent = root;

pose.translate(node, { x: 0, y: 2, z: 0 });
pose.worldPosition(node); // { x: 10, y: 2, z: 0 }
pose.setWorldPosition(node, { x: 0, y: 0, z: 0 }); // node.position is now { x: -10, y: 0, z: 0 }
```

`pose.translate` and `pose.setWorldPosition` assign a new position object instead of mutating the current one, so a property setter on the item sees the change. Nothing is cached here: every call reads the hierarchy as it is.

## API overview

| Namespace    | Functions                                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cartesian3` | `create`, `isCartesian3`, `set`, `copy`, `add`, `subtract`, `scale`, `multiply`, `negate`, `dot`, `cross`, `length`, `lengthSquared`, `distance`, `distanceSquared`, `normalize`, `lerp`, `equals` |
| `quaternion` | `create`, `isQuaternion`, `set`, `identity`, `copy`, `fromAxisAngleRadians`, `fromYawPitchRollRadians`, `multiply`, `conjugate`, `dot`, `normalize`, `rotate`, `slerp`, `equals`                   |
| `matrix4`    | `create`, `isMatrix4`, `identity`, `copy`, `compose`, `decompose`, `multiply`, `invert`, `translation`, `transformPoint`, `transformDirection`, `equals`                                           |
| `pose`       | `localMatrix`, `worldMatrix`, `worldPosition`, `setWorldPosition`, `translate`, `worldDistance`                                                                                                    |

Types: `ICartesian2`, `ICartesian3`, `ICartesian4`, `IQuaternion`, `Matrix4`, `ReadonlyMatrix4`, `IPose`, `IPosed`.

## Scope

In: coordinates, rotations, affine transforms, poses and their hierarchy.

Not yet in: bounds, planes, convex hulls, simplification and the other geometry modules of SpaceXR Core. They can move here once they are rewritten on these plain-data types.

## Development

```bash
npm install
npm run check
```

`npm run check` formats, lints, type checks, tests, builds and generates the TypeDoc API documentation.

## License

Apache-2.0. See [LICENSE](LICENSE).
