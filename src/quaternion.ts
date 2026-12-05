import type { ICartesian3, IQuaternion } from "./types";

/**
 * Creates a quaternion. The default is the identity rotation.
 *
 * @param x - Vector part along the first axis.
 * @param y - Vector part along the second axis.
 * @param z - Vector part along the third axis.
 * @param w - Scalar part.
 * @returns A new plain object.
 */
export function create(x = 0, y = 0, z = 0, w = 1): IQuaternion {
    return { x, y, z, w };
}

/**
 * Tells whether a value is a quaternion.
 *
 * @param value - Value to test.
 * @returns `true` when `x`, `y`, `z` and `w` are all numbers.
 */
export function isQuaternion(value: unknown): value is IQuaternion {
    if (typeof value !== "object" || value === null) {
        return false;
    }
    const candidate = value as Partial<IQuaternion>;
    return (
        typeof candidate.x === "number" &&
        typeof candidate.y === "number" &&
        typeof candidate.z === "number" &&
        typeof candidate.w === "number"
    );
}

/**
 * Writes four components into a quaternion.
 *
 * @param target - Mutable output object.
 * @param x - Vector part along the first axis.
 * @param y - Vector part along the second axis.
 * @param z - Vector part along the third axis.
 * @param w - Scalar part.
 * @returns The target.
 */
export function set(target: IQuaternion, x: number, y: number, z: number, w: number): IQuaternion {
    target.x = x;
    target.y = y;
    target.z = z;
    target.w = w;
    return target;
}

/**
 * Writes the identity rotation.
 *
 * @param target - Optional mutable output object, used to avoid an allocation.
 * @returns The target populated with `(0, 0, 0, 1)`.
 */
export function identity(target?: IQuaternion): IQuaternion {
    return set(target ?? create(), 0, 0, 0, 1);
}

/**
 * Copies a quaternion.
 *
 * @param source - Quaternion to copy.
 * @param target - Optional mutable output object, used to avoid an allocation.
 * @returns The target populated with the components of the source.
 */
export function copy(source: IQuaternion, target?: IQuaternion): IQuaternion {
    return set(target ?? create(), source.x, source.y, source.z, source.w);
}

/**
 * Builds the rotation of an angle around an axis.
 *
 * @param axis - Rotation axis. It does not need to be a unit vector. A zero
 * axis gives the identity rotation.
 * @param angleRadians - Right-handed rotation angle in radians.
 * @param target - Optional mutable output object, used to avoid an allocation.
 * @returns The target populated with a unit quaternion.
 */
export function fromAxisAngleRadians(axis: ICartesian3, angleRadians: number, target?: IQuaternion): IQuaternion {
    const magnitude = Math.hypot(axis.x, axis.y, axis.z);
    if (magnitude === 0) {
        return identity(target);
    }
    const half = angleRadians * 0.5;
    const factor = Math.sin(half) / magnitude;
    return set(target ?? create(), axis.x * factor, axis.y * factor, axis.z * factor, Math.cos(half));
}

/**
 * Builds a rotation from yaw, pitch and roll angles.
 *
 * Roll turns around X, pitch around Y and yaw around Z, in a right-handed
 * frame. Roll is applied first, then pitch, then yaw, each around the fixed
 * axes of the parent frame: the result is `qz(yaw) * qy(pitch) * qx(roll)`.
 * With X forward, Y left and Z up, this is the aerospace heading, elevation
 * and bank sequence.
 *
 * @param yawRadians - Rotation around Z in radians.
 * @param pitchRadians - Rotation around Y in radians.
 * @param rollRadians - Rotation around X in radians.
 * @param target - Optional mutable output object, used to avoid an allocation.
 * @returns The target populated with a unit quaternion.
 */
export function fromYawPitchRollRadians(yawRadians: number, pitchRadians: number, rollRadians: number, target?: IQuaternion): IQuaternion {
    const cy = Math.cos(yawRadians * 0.5);
    const sy = Math.sin(yawRadians * 0.5);
    const cp = Math.cos(pitchRadians * 0.5);
    const sp = Math.sin(pitchRadians * 0.5);
    const cr = Math.cos(rollRadians * 0.5);
    const sr = Math.sin(rollRadians * 0.5);
    return set(
        target ?? create(),
        sr * cp * cy - cr * sp * sy,
        cr * sp * cy + sr * cp * sy,
        cr * cp * sy - sr * sp * cy,
        cr * cp * cy + sr * sp * sy,
    );
}

/**
 * Composes two rotations with the Hamilton product.
 *
 * The result applies `b` first, then `a`: rotating a vector by `a * b` is
 * rotating it by `b`, then rotating the result by `a`.
 *
 * @param a - Rotation applied last.
 * @param b - Rotation applied first.
 * @param target - Optional mutable output object. It may be one of the operands.
 * @returns The target populated with `a * b`.
 */
export function multiply(a: IQuaternion, b: IQuaternion, target?: IQuaternion): IQuaternion {
    const x = a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y;
    const y = a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x;
    const z = a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w;
    const w = a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z;
    return set(target ?? create(), x, y, z, w);
}

/**
 * Computes the conjugate, which is the inverse rotation of a unit quaternion.
 *
 * @param q - Quaternion to conjugate.
 * @param target - Optional mutable output object. It may be the operand.
 * @returns The target populated with `(-x, -y, -z, w)`.
 */
export function conjugate(q: IQuaternion, target?: IQuaternion): IQuaternion {
    return set(target ?? create(), -q.x, -q.y, -q.z, q.w);
}

/**
 * Computes the dot product of two quaternions.
 *
 * @param a - First operand.
 * @param b - Second operand.
 * @returns The scalar product of the four components.
 */
export function dot(a: IQuaternion, b: IQuaternion): number {
    return a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
}

/**
 * Scales a quaternion to unit length, so that it is a rotation, dividing
 * each component by the length.
 *
 * @param q - Quaternion to normalize.
 * @param target - Optional mutable output object. It may be the operand.
 * @returns The target populated with the unit quaternion, or with the identity
 * when the input has no length.
 */
export function normalize(q: IQuaternion, target?: IQuaternion): IQuaternion {
    const magnitude = Math.hypot(q.x, q.y, q.z, q.w);
    if (magnitude === 0) {
        return identity(target);
    }
    return set(target ?? create(), q.x / magnitude, q.y / magnitude, q.z / magnitude, q.w / magnitude);
}

/**
 * Rotates a vector by a unit quaternion.
 *
 * @param q - Rotation, as a unit quaternion.
 * @param v - Vector to rotate.
 * @param target - Optional mutable output object. It may be the vector.
 * @returns The target populated with the rotated vector.
 */
export function rotate(q: IQuaternion, v: ICartesian3, target?: ICartesian3): ICartesian3 {
    const { x: vx, y: vy, z: vz } = v;
    // t = 2 * (q.xyz x v), then v' = v + w * t + q.xyz x t.
    const tx = 2 * (q.y * vz - q.z * vy);
    const ty = 2 * (q.z * vx - q.x * vz);
    const tz = 2 * (q.x * vy - q.y * vx);
    const output = target ?? { x: 0, y: 0, z: 0 };
    output.x = vx + q.w * tx + (q.y * tz - q.z * ty);
    output.y = vy + q.w * ty + (q.z * tx - q.x * tz);
    output.z = vz + q.w * tz + (q.x * ty - q.y * tx);
    return output;
}

/**
 * Interpolates between two rotations along the shortest arc, at constant
 * angular speed.
 *
 * @param a - Rotation at `t = 0`, as a unit quaternion.
 * @param b - Rotation at `t = 1`, as a unit quaternion.
 * @param t - Interpolation parameter in `[0, 1]`.
 * @param target - Optional mutable output object. It may be one of the operands.
 * @returns The target populated with a unit quaternion.
 */
export function slerp(a: IQuaternion, b: IQuaternion, t: number, target?: IQuaternion): IQuaternion {
    let cosine = dot(a, b);
    // q and -q are the same rotation: take the one on the side of `a`.
    const sign = cosine < 0 ? -1 : 1;
    cosine *= sign;
    let weightA = 1 - t;
    let weightB = t;
    if (cosine < 1 - 1e-9) {
        const angle = Math.acos(cosine);
        const sine = Math.sin(angle);
        weightA = Math.sin((1 - t) * angle) / sine;
        weightB = Math.sin(t * angle) / sine;
    }
    weightB *= sign;
    const output = set(
        target ?? create(),
        a.x * weightA + b.x * weightB,
        a.y * weightA + b.y * weightB,
        a.z * weightA + b.z * weightB,
        a.w * weightA + b.w * weightB,
    );
    return normalize(output, output);
}

/**
 * Compares two quaternions component by component.
 *
 * `q` and `-q` describe the same rotation but are not equal here. Use
 * `Math.abs(dot(a, b))` to compare rotations.
 *
 * @param a - First operand.
 * @param b - Second operand.
 * @param epsilon - Largest accepted absolute difference on each component.
 * @returns `true` when every component differs by at most `epsilon`.
 */
export function equals(a: IQuaternion, b: IQuaternion, epsilon = 0): boolean {
    return (
        Math.abs(a.x - b.x) <= epsilon && Math.abs(a.y - b.y) <= epsilon && Math.abs(a.z - b.z) <= epsilon && Math.abs(a.w - b.w) <= epsilon
    );
}
