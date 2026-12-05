import type { ICartesian3 } from "./types";

/**
 * Creates a three-dimensional Cartesian coordinate.
 *
 * @param x - First component.
 * @param y - Second component.
 * @param z - Third component.
 * @returns A new plain object.
 */
export function create(x = 0, y = 0, z = 0): ICartesian3 {
    return { x, y, z };
}

/**
 * Tells whether a value is a three-dimensional Cartesian coordinate.
 *
 * @param value - Value to test.
 * @returns `true` when `x`, `y` and `z` are all numbers.
 */
export function isCartesian3(value: unknown): value is ICartesian3 {
    if (typeof value !== "object" || value === null) {
        return false;
    }
    const candidate = value as Partial<ICartesian3>;
    return typeof candidate.x === "number" && typeof candidate.y === "number" && typeof candidate.z === "number";
}

/**
 * Writes three components into a coordinate.
 *
 * @param target - Mutable output object.
 * @param x - First component.
 * @param y - Second component.
 * @param z - Third component.
 * @returns The target.
 */
export function set(target: ICartesian3, x: number, y: number, z: number): ICartesian3 {
    target.x = x;
    target.y = y;
    target.z = z;
    return target;
}

/**
 * Copies a coordinate.
 *
 * @param source - Coordinate to copy.
 * @param target - Optional mutable output object, used to avoid an allocation.
 * @returns The target populated with the components of the source.
 */
export function copy(source: ICartesian3, target?: ICartesian3): ICartesian3 {
    return set(target ?? create(), source.x, source.y, source.z);
}

/**
 * Adds two coordinates component by component.
 *
 * @param a - First operand.
 * @param b - Second operand.
 * @param target - Optional mutable output object. It may be one of the operands.
 * @returns The target populated with `a + b`.
 */
export function add(a: ICartesian3, b: ICartesian3, target?: ICartesian3): ICartesian3 {
    return set(target ?? create(), a.x + b.x, a.y + b.y, a.z + b.z);
}

/**
 * Subtracts two coordinates component by component.
 *
 * @param a - First operand.
 * @param b - Second operand.
 * @param target - Optional mutable output object. It may be one of the operands.
 * @returns The target populated with `a - b`.
 */
export function subtract(a: ICartesian3, b: ICartesian3, target?: ICartesian3): ICartesian3 {
    return set(target ?? create(), a.x - b.x, a.y - b.y, a.z - b.z);
}

/**
 * Multiplies a coordinate by a scalar.
 *
 * @param a - Coordinate to scale.
 * @param factor - Scalar factor.
 * @param target - Optional mutable output object. It may be the operand.
 * @returns The target populated with `a * factor`.
 */
export function scale(a: ICartesian3, factor: number, target?: ICartesian3): ICartesian3 {
    return set(target ?? create(), a.x * factor, a.y * factor, a.z * factor);
}

/**
 * Multiplies two coordinates component by component.
 *
 * @param a - First operand.
 * @param b - Second operand.
 * @param target - Optional mutable output object. It may be one of the operands.
 * @returns The target populated with `(a.x * b.x, a.y * b.y, a.z * b.z)`.
 */
export function multiply(a: ICartesian3, b: ICartesian3, target?: ICartesian3): ICartesian3 {
    return set(target ?? create(), a.x * b.x, a.y * b.y, a.z * b.z);
}

/**
 * Reverses a coordinate.
 *
 * @param a - Coordinate to reverse.
 * @param target - Optional mutable output object. It may be the operand.
 * @returns The target populated with `-a`.
 */
export function negate(a: ICartesian3, target?: ICartesian3): ICartesian3 {
    return set(target ?? create(), -a.x, -a.y, -a.z);
}

/**
 * Computes the dot product of two vectors.
 *
 * @param a - First operand.
 * @param b - Second operand.
 * @returns The scalar `a . b`.
 */
export function dot(a: ICartesian3, b: ICartesian3): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

/**
 * Computes the right-handed cross product of two vectors.
 *
 * @param a - First operand.
 * @param b - Second operand.
 * @param target - Optional mutable output object. It may be one of the operands.
 * @returns The target populated with `a x b`.
 */
export function cross(a: ICartesian3, b: ICartesian3, target?: ICartesian3): ICartesian3 {
    return set(target ?? create(), a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
}

/**
 * Computes the squared Euclidean length of a vector.
 *
 * @param a - Vector to measure.
 * @returns The squared length, in the squared unit of the components.
 */
export function lengthSquared(a: ICartesian3): number {
    return a.x * a.x + a.y * a.y + a.z * a.z;
}

/**
 * Computes the Euclidean length of a vector.
 *
 * @param a - Vector to measure.
 * @returns The length, in the unit of the components.
 */
export function length(a: ICartesian3): number {
    return Math.hypot(a.x, a.y, a.z);
}

/**
 * Computes the squared Euclidean distance between two points.
 *
 * @param a - First point.
 * @param b - Second point.
 * @returns The squared distance, in the squared unit of the components.
 */
export function distanceSquared(a: ICartesian3, b: ICartesian3): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const dz = a.z - b.z;
    return dx * dx + dy * dy + dz * dz;
}

/**
 * Computes the Euclidean distance between two points.
 *
 * @param a - First point.
 * @param b - Second point.
 * @returns The distance, in the unit of the components.
 */
export function distance(a: ICartesian3, b: ICartesian3): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/**
 * Scales a vector to unit length, dividing each component by the length.
 *
 * @param a - Vector to normalize.
 * @param target - Optional mutable output object. It may be the operand.
 * @returns The target populated with the unit vector, or with zero when the
 * input has no length.
 */
export function normalize(a: ICartesian3, target?: ICartesian3): ICartesian3 {
    const magnitude = length(a);
    return magnitude === 0 ? set(target ?? create(), 0, 0, 0) : set(target ?? create(), a.x / magnitude, a.y / magnitude, a.z / magnitude);
}

/**
 * Interpolates linearly between two coordinates.
 *
 * @param a - Value at `t = 0`.
 * @param b - Value at `t = 1`.
 * @param t - Interpolation parameter. Values outside `[0, 1]` extrapolate.
 * @param target - Optional mutable output object. It may be one of the operands.
 * @returns The target populated with `a + (b - a) * t`.
 */
export function lerp(a: ICartesian3, b: ICartesian3, t: number, target?: ICartesian3): ICartesian3 {
    return set(target ?? create(), a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
}

/**
 * Compares two coordinates component by component.
 *
 * @param a - First operand.
 * @param b - Second operand.
 * @param epsilon - Largest accepted absolute difference on each component.
 * @returns `true` when every component differs by at most `epsilon`.
 */
export function equals(a: ICartesian3, b: ICartesian3, epsilon = 0): boolean {
    return Math.abs(a.x - b.x) <= epsilon && Math.abs(a.y - b.y) <= epsilon && Math.abs(a.z - b.z) <= epsilon;
}
