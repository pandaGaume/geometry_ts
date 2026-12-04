/**
 * Mutable two-dimensional Cartesian coordinate, as plain data.
 */
export interface ICartesian2 {
    /** First Cartesian component. */
    x: number;
    /** Second Cartesian component. */
    y: number;
}

/**
 * Mutable three-dimensional Cartesian coordinate, as plain data.
 *
 * Structurally identical to `ICartesian3` of `@spacexr/geodesy` and to the
 * optional position of a `@cyanmycelium/graph-core` node: a value of one is a
 * value of the others. This package attaches no unit and no frame to it. The
 * axis meaning and the unit are those of the coordinate system that produced
 * the value.
 */
export interface ICartesian3 {
    /** First Cartesian component. */
    x: number;
    /** Second Cartesian component. */
    y: number;
    /** Third Cartesian component. */
    z: number;
}

/**
 * Mutable four-dimensional Cartesian coordinate, as plain data.
 */
export interface ICartesian4 {
    /** First Cartesian component. */
    x: number;
    /** Second Cartesian component. */
    y: number;
    /** Third Cartesian component. */
    z: number;
    /** Fourth Cartesian component. */
    w: number;
}

/**
 * Mutable quaternion, as plain data, in the Hamilton convention.
 *
 * `x`, `y` and `z` are the vector part and `w` is the scalar part. A rotation
 * is a unit quaternion. The identity rotation is `(0, 0, 0, 1)`. Rotations are
 * right-handed: a positive angle turns counter-clockwise when the axis points
 * toward the observer.
 */
export interface IQuaternion {
    /** Vector part along the first axis. */
    x: number;
    /** Vector part along the second axis. */
    y: number;
    /** Vector part along the third axis. */
    z: number;
    /** Scalar part. */
    w: number;
}

/**
 * Mutable 4x4 matrix stored as 16 numbers in column-major order.
 *
 * The element at row `r` and column `c` is at index `c * 4 + r`. Vectors are
 * columns, so a point is transformed as `M * p` and the translation of an
 * affine transform is at indices 12, 13 and 14. This is the layout of WebGL,
 * glTF and Babylon.js.
 */
export type Matrix4 = Float64Array | number[];

/**
 * Read-only view of a {@link Matrix4}: any indexable sequence of 16 numbers in
 * column-major order.
 */
export type ReadonlyMatrix4 = ArrayLike<number>;

/**
 * Local pose of an item: where it is, how it is turned and how it is scaled,
 * in the frame of its parent.
 *
 * Every member is optional. A missing `position` is the origin, a missing
 * `orientation` is the identity rotation and a missing `scale` is one on each
 * axis, so an item that only carries a position, such as a graph node, is a
 * valid pose.
 */
export interface IPose {
    /** Translation from the parent frame origin. Missing means the origin. */
    position?: ICartesian3 | undefined;
    /** Rotation, as a unit quaternion. Missing means no rotation. */
    orientation?: IQuaternion | undefined;
    /** Scale on each local axis. Missing means one on each axis. */
    scale?: ICartesian3 | undefined;
}

/**
 * A pose placed in a hierarchy: its frame is expressed in the frame of
 * `parent`, and the frame of an item without parent is the world frame.
 *
 * The contract is structural. An object satisfies it by exposing an optional
 * `position` and an optional `parent`, whatever its class, which is how graph
 * nodes are manipulated without this package depending on a graph package.
 */
export interface IPosed extends IPose {
    /** Item whose frame this pose is expressed in. Missing means the world frame. */
    parent?: IPosed | undefined;
}
