import type { ICartesian3, IQuaternion, Matrix4, ReadonlyMatrix4 } from "./types";

/**
 * Creates a 4x4 identity matrix.
 *
 * @returns A new `Float64Array` of 16 numbers in column-major order.
 */
export function create(): Float64Array {
    const matrix = new Float64Array(16);
    matrix[0] = 1;
    matrix[5] = 1;
    matrix[10] = 1;
    matrix[15] = 1;
    return matrix;
}

/**
 * Tells whether a value can be read as a 4x4 matrix.
 *
 * @param value - Value to test.
 * @returns `true` for an array or a typed array of exactly 16 numbers.
 */
export function isMatrix4(value: unknown): value is Matrix4 {
    if (value instanceof Float64Array) {
        return value.length === 16;
    }
    return Array.isArray(value) && value.length === 16 && value.every((entry) => typeof entry === "number");
}

/**
 * Writes the identity matrix.
 *
 * @param target - Optional mutable output matrix, used to avoid an allocation.
 * @returns The target populated with the identity.
 */
export function identity(target?: Matrix4): Matrix4 {
    const output = target ?? create();
    for (let index = 0; index < 16; index++) {
        output[index] = index % 5 === 0 ? 1 : 0;
    }
    return output;
}

/**
 * Copies a matrix.
 *
 * @param source - Matrix to copy.
 * @param target - Optional mutable output matrix, used to avoid an allocation.
 * @returns The target populated with the 16 entries of the source.
 */
export function copy(source: ReadonlyMatrix4, target?: Matrix4): Matrix4 {
    const output = target ?? create();
    for (let index = 0; index < 16; index++) {
        output[index] = source[index]!;
    }
    return output;
}

/**
 * Reads an optional matrix, such as a glTF node matrix or a 3D Tiles tile
 * transform, where a missing value means no transform.
 *
 * @param source - Matrix to read, or `undefined`.
 * @param target - Optional mutable output matrix, used to avoid an allocation.
 * @returns The target populated with the 16 entries of the source, or with
 * the identity when the source is missing.
 */
export function from(source: ReadonlyMatrix4 | undefined, target?: Matrix4): Matrix4 {
    return source ? copy(source, target) : identity(target);
}

/**
 * Computes the largest scale a matrix applies along one of its basis axes:
 * the length of the longest of its first three columns.
 *
 * For a translation, rotation and scale transform, this is the largest
 * absolute scale factor, so a sphere of radius `r` is enclosed by a sphere of
 * radius `r * maximumScale(matrix)` once transformed. A matrix with shear may
 * stretch more along a direction that is not one of its axes.
 *
 * @param matrix - Matrix to measure.
 * @returns The largest basis column length.
 */
export function maximumScale(matrix: ReadonlyMatrix4): number {
    return Math.max(
        Math.hypot(matrix[0]!, matrix[1]!, matrix[2]!),
        Math.hypot(matrix[4]!, matrix[5]!, matrix[6]!),
        Math.hypot(matrix[8]!, matrix[9]!, matrix[10]!),
    );
}

/**
 * Composes an affine transform from a translation, a rotation and a scale.
 *
 * The result is `T(position) * R(orientation) * S(scale)`: a point is scaled
 * first, then rotated, then translated. Each argument may be missing, in which
 * case it is the origin, the identity rotation or a scale of one.
 *
 * @param position - Translation. Missing means the origin.
 * @param orientation - Rotation, as a unit quaternion. Missing means no rotation.
 * @param scale - Scale on each local axis. Missing means one on each axis.
 * @param target - Optional mutable output matrix, used to avoid an allocation.
 * @returns The target populated with the composed transform.
 */
export function compose(position?: ICartesian3, orientation?: IQuaternion, scale?: ICartesian3, target?: Matrix4): Matrix4 {
    const output = target ?? create();
    const qx = orientation?.x ?? 0;
    const qy = orientation?.y ?? 0;
    const qz = orientation?.z ?? 0;
    const qw = orientation?.w ?? 1;
    const sx = scale?.x ?? 1;
    const sy = scale?.y ?? 1;
    const sz = scale?.z ?? 1;
    const x2 = qx + qx;
    const y2 = qy + qy;
    const z2 = qz + qz;
    const xx = qx * x2;
    const xy = qx * y2;
    const xz = qx * z2;
    const yy = qy * y2;
    const yz = qy * z2;
    const zz = qz * z2;
    const wx = qw * x2;
    const wy = qw * y2;
    const wz = qw * z2;
    // Column 0: the local X axis, rotated then scaled.
    output[0] = (1 - (yy + zz)) * sx;
    output[1] = (xy + wz) * sx;
    output[2] = (xz - wy) * sx;
    output[3] = 0;
    // Column 1: the local Y axis.
    output[4] = (xy - wz) * sy;
    output[5] = (1 - (xx + zz)) * sy;
    output[6] = (yz + wx) * sy;
    output[7] = 0;
    // Column 2: the local Z axis.
    output[8] = (xz + wy) * sz;
    output[9] = (yz - wx) * sz;
    output[10] = (1 - (xx + yy)) * sz;
    output[11] = 0;
    // Column 3: the translation.
    output[12] = position?.x ?? 0;
    output[13] = position?.y ?? 0;
    output[14] = position?.z ?? 0;
    output[15] = 1;
    return output;
}

/**
 * Decomposes an affine transform into a translation, a rotation and a scale,
 * the inverse of {@link compose}.
 *
 * A reflection is reported as a negative scale on the first axis. The matrix
 * must not carry shear: a sheared matrix has no such decomposition and the
 * result is then an approximation.
 *
 * @param matrix - Affine transform to decompose.
 * @param position - Optional mutable output for the translation.
 * @param orientation - Optional mutable output for the rotation.
 * @param scale - Optional mutable output for the scale.
 * @returns `false` when a scale is zero, in which case the rotation cannot be
 * recovered and `orientation` is left untouched. The translation and the scale
 * are written in every case.
 */
export function decompose(matrix: ReadonlyMatrix4, position?: ICartesian3, orientation?: IQuaternion, scale?: ICartesian3): boolean {
    const m0 = matrix[0]!;
    const m1 = matrix[1]!;
    const m2 = matrix[2]!;
    const m4 = matrix[4]!;
    const m5 = matrix[5]!;
    const m6 = matrix[6]!;
    const m8 = matrix[8]!;
    const m9 = matrix[9]!;
    const m10 = matrix[10]!;
    if (position) {
        position.x = matrix[12]!;
        position.y = matrix[13]!;
        position.z = matrix[14]!;
    }
    let sx = Math.hypot(m0, m1, m2);
    const sy = Math.hypot(m4, m5, m6);
    const sz = Math.hypot(m8, m9, m10);
    const determinant = m0 * (m5 * m10 - m6 * m9) - m4 * (m1 * m10 - m2 * m9) + m8 * (m1 * m6 - m2 * m5);
    if (determinant < 0) {
        sx = -sx;
    }
    if (scale) {
        scale.x = sx;
        scale.y = sy;
        scale.z = sz;
    }
    if (sx === 0 || sy === 0 || sz === 0) {
        return false;
    }
    if (orientation) {
        // The rotation matrix: each column divided by its scale.
        const r00 = m0 / sx;
        const r10 = m1 / sx;
        const r20 = m2 / sx;
        const r01 = m4 / sy;
        const r11 = m5 / sy;
        const r21 = m6 / sy;
        const r02 = m8 / sz;
        const r12 = m9 / sz;
        const r22 = m10 / sz;
        const trace = r00 + r11 + r22;
        if (trace > 0) {
            const s = 0.5 / Math.sqrt(trace + 1);
            orientation.w = 0.25 / s;
            orientation.x = (r21 - r12) * s;
            orientation.y = (r02 - r20) * s;
            orientation.z = (r10 - r01) * s;
        } else if (r00 > r11 && r00 > r22) {
            const s = 2 * Math.sqrt(1 + r00 - r11 - r22);
            orientation.w = (r21 - r12) / s;
            orientation.x = 0.25 * s;
            orientation.y = (r01 + r10) / s;
            orientation.z = (r02 + r20) / s;
        } else if (r11 > r22) {
            const s = 2 * Math.sqrt(1 + r11 - r00 - r22);
            orientation.w = (r02 - r20) / s;
            orientation.x = (r01 + r10) / s;
            orientation.y = 0.25 * s;
            orientation.z = (r12 + r21) / s;
        } else {
            const s = 2 * Math.sqrt(1 + r22 - r00 - r11);
            orientation.w = (r10 - r01) / s;
            orientation.x = (r02 + r20) / s;
            orientation.y = (r12 + r21) / s;
            orientation.z = 0.25 * s;
        }
    }
    return true;
}

/**
 * Multiplies two matrices.
 *
 * The result applies `b` first, then `a`. In a hierarchy, the world transform
 * of a child is `multiply(parentWorld, childLocal)`.
 *
 * @param a - Left operand, applied last.
 * @param b - Right operand, applied first.
 * @param target - Optional mutable output matrix. It may be one of the operands.
 * @returns The target populated with `a * b`.
 */
export function multiply(a: ReadonlyMatrix4, b: ReadonlyMatrix4, target?: Matrix4): Matrix4 {
    const a00 = a[0]!;
    const a10 = a[1]!;
    const a20 = a[2]!;
    const a30 = a[3]!;
    const a01 = a[4]!;
    const a11 = a[5]!;
    const a21 = a[6]!;
    const a31 = a[7]!;
    const a02 = a[8]!;
    const a12 = a[9]!;
    const a22 = a[10]!;
    const a32 = a[11]!;
    const a03 = a[12]!;
    const a13 = a[13]!;
    const a23 = a[14]!;
    const a33 = a[15]!;
    const output = target ?? create();
    for (let column = 0; column < 4; column++) {
        const offset = column * 4;
        const b0 = b[offset]!;
        const b1 = b[offset + 1]!;
        const b2 = b[offset + 2]!;
        const b3 = b[offset + 3]!;
        output[offset] = a00 * b0 + a01 * b1 + a02 * b2 + a03 * b3;
        output[offset + 1] = a10 * b0 + a11 * b1 + a12 * b2 + a13 * b3;
        output[offset + 2] = a20 * b0 + a21 * b1 + a22 * b2 + a23 * b3;
        output[offset + 3] = a30 * b0 + a31 * b1 + a32 * b2 + a33 * b3;
    }
    return output;
}

/**
 * Inverts a matrix.
 *
 * @param matrix - Matrix to invert.
 * @param target - Optional mutable output matrix. It may be the operand.
 * @returns The target populated with the inverse, or `undefined` when the
 * matrix is singular, in which case the target is left untouched.
 */
export function invert(matrix: ReadonlyMatrix4, target?: Matrix4): Matrix4 | undefined {
    const a00 = matrix[0]!;
    const a01 = matrix[1]!;
    const a02 = matrix[2]!;
    const a03 = matrix[3]!;
    const a10 = matrix[4]!;
    const a11 = matrix[5]!;
    const a12 = matrix[6]!;
    const a13 = matrix[7]!;
    const a20 = matrix[8]!;
    const a21 = matrix[9]!;
    const a22 = matrix[10]!;
    const a23 = matrix[11]!;
    const a30 = matrix[12]!;
    const a31 = matrix[13]!;
    const a32 = matrix[14]!;
    const a33 = matrix[15]!;
    const b00 = a00 * a11 - a01 * a10;
    const b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11;
    const b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30;
    const b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31;
    const b11 = a22 * a33 - a23 * a32;
    const determinant = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (determinant === 0 || !Number.isFinite(determinant)) {
        return undefined;
    }
    const factor = 1 / determinant;
    const output = target ?? create();
    output[0] = (a11 * b11 - a12 * b10 + a13 * b09) * factor;
    output[1] = (a02 * b10 - a01 * b11 - a03 * b09) * factor;
    output[2] = (a31 * b05 - a32 * b04 + a33 * b03) * factor;
    output[3] = (a22 * b04 - a21 * b05 - a23 * b03) * factor;
    output[4] = (a12 * b08 - a10 * b11 - a13 * b07) * factor;
    output[5] = (a00 * b11 - a02 * b08 + a03 * b07) * factor;
    output[6] = (a32 * b02 - a30 * b05 - a33 * b01) * factor;
    output[7] = (a20 * b05 - a22 * b02 + a23 * b01) * factor;
    output[8] = (a10 * b10 - a11 * b08 + a13 * b06) * factor;
    output[9] = (a01 * b08 - a00 * b10 - a03 * b06) * factor;
    output[10] = (a30 * b04 - a31 * b02 + a33 * b00) * factor;
    output[11] = (a21 * b02 - a20 * b04 - a23 * b00) * factor;
    output[12] = (a11 * b07 - a10 * b09 - a12 * b06) * factor;
    output[13] = (a00 * b09 - a01 * b07 + a02 * b06) * factor;
    output[14] = (a31 * b01 - a30 * b03 - a32 * b00) * factor;
    output[15] = (a20 * b03 - a21 * b01 + a22 * b00) * factor;
    return output;
}

/**
 * Reads the translation of an affine transform.
 *
 * @param matrix - Affine transform.
 * @param target - Optional mutable output object, used to avoid an allocation.
 * @returns The target populated with the entries 12, 13 and 14.
 */
export function translation(matrix: ReadonlyMatrix4, target?: ICartesian3): ICartesian3 {
    const output = target ?? { x: 0, y: 0, z: 0 };
    output.x = matrix[12]!;
    output.y = matrix[13]!;
    output.z = matrix[14]!;
    return output;
}

/**
 * Transforms a point by an affine transform: rotation, scale and translation
 * all apply. The bottom row of the matrix is ignored.
 *
 * @param matrix - Affine transform.
 * @param point - Point to transform.
 * @param target - Optional mutable output object. It may be the point.
 * @returns The target populated with the transformed point.
 */
export function transformPoint(matrix: ReadonlyMatrix4, point: ICartesian3, target?: ICartesian3): ICartesian3 {
    const { x, y, z } = point;
    const output = target ?? { x: 0, y: 0, z: 0 };
    output.x = matrix[0]! * x + matrix[4]! * y + matrix[8]! * z + matrix[12]!;
    output.y = matrix[1]! * x + matrix[5]! * y + matrix[9]! * z + matrix[13]!;
    output.z = matrix[2]! * x + matrix[6]! * y + matrix[10]! * z + matrix[14]!;
    return output;
}

/**
 * Transforms a direction by an affine transform: rotation and scale apply,
 * translation does not.
 *
 * @param matrix - Affine transform.
 * @param direction - Direction to transform.
 * @param target - Optional mutable output object. It may be the direction.
 * @returns The target populated with the transformed direction. It is not
 * normalized.
 */
export function transformDirection(matrix: ReadonlyMatrix4, direction: ICartesian3, target?: ICartesian3): ICartesian3 {
    const { x, y, z } = direction;
    const output = target ?? { x: 0, y: 0, z: 0 };
    output.x = matrix[0]! * x + matrix[4]! * y + matrix[8]! * z;
    output.y = matrix[1]! * x + matrix[5]! * y + matrix[9]! * z;
    output.z = matrix[2]! * x + matrix[6]! * y + matrix[10]! * z;
    return output;
}

/**
 * Compares two matrices entry by entry.
 *
 * @param a - First operand.
 * @param b - Second operand.
 * @param epsilon - Largest accepted absolute difference on each entry.
 * @returns `true` when the 16 entries differ by at most `epsilon`.
 */
export function equals(a: ReadonlyMatrix4, b: ReadonlyMatrix4, epsilon = 0): boolean {
    for (let index = 0; index < 16; index++) {
        if (!(Math.abs(a[index]! - b[index]!) <= epsilon)) {
            return false;
        }
    }
    return true;
}
