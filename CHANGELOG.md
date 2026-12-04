# Changelog

All notable changes to this project will be documented in this file.

The format is based on Keep a Changelog and this project follows Semantic Versioning.

## [Unreleased]

## [0.1.0] - 2026-12-04

### Added

- Plain-data types `ICartesian2`, `ICartesian3`, `ICartesian4`, `IQuaternion`, `Matrix4`, `ReadonlyMatrix4`, `IPose` and `IPosed`.
- `cartesian3`: vector arithmetic, products, lengths, distances, normalization and interpolation.
- `quaternion`: axis and angle, yaw, pitch and roll, Hamilton product, conjugate, vector rotation and spherical interpolation.
- `matrix4`: column-major 4x4 matrices, composition and decomposition of a translation, a rotation and a scale, product, inverse, point and direction transforms.
- `pose`: local and world transforms of an item in a hierarchy, world position, moving an item by an offset or to a world position, world distance.
