import { describe, expect, it } from "vitest";

import { cartesian3, matrix4, quaternion } from "../src";

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const Z = { x: 0, y: 0, z: 1 };

describe("matrix4", () => {
    it("creates and writes the identity in column-major order", () => {
        expect(Array.from(matrix4.create())).toEqual(IDENTITY);
        expect(matrix4.identity(new Array<number>(16).fill(7))).toEqual(IDENTITY);
        expect(matrix4.isMatrix4(matrix4.create())).toBe(true);
        expect(matrix4.isMatrix4(IDENTITY)).toBe(true);
        expect(matrix4.isMatrix4(IDENTITY.slice(1))).toBe(false);
        expect(matrix4.isMatrix4({ length: 16 })).toBe(false);
    });

    it("reads an optional matrix, a missing one being the identity", () => {
        const values = [2, 0, 0, 0, 0, 3, 0, 0, 0, 0, 4, 0, 1, 2, 3, 1];
        const target = matrix4.create();

        expect(Array.from(matrix4.from(values))).toEqual(values);
        expect(Array.from(matrix4.from(undefined))).toEqual(IDENTITY);
        expect(matrix4.from(values, target)).toBe(target);
        expect(matrix4.from(undefined, target)).toBe(target);
        expect(Array.from(target)).toEqual(IDENTITY);
    });

    it("measures the largest scale along a basis axis, whatever the rotation", () => {
        const scale = { x: 2, y: 0.5, z: 3 };
        const rotated = matrix4.compose({ x: 7, y: -8, z: 9 }, quaternion.fromYawPitchRollRadians(0.4, 1.1, -2), scale);

        expect(matrix4.maximumScale(matrix4.create())).toBe(1);
        expect(matrix4.maximumScale(matrix4.compose(undefined, undefined, { x: -5, y: 1, z: 2 }))).toBe(5);
        expect(matrix4.maximumScale(rotated)).toBeCloseTo(3, 14);
    });

    it("composes missing members as their neutral value", () => {
        expect(Array.from(matrix4.compose())).toEqual(IDENTITY);
        expect(Array.from(matrix4.compose({ x: 1, y: 2, z: 3 }))).toEqual([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 2, 3, 1]);
        expect(Array.from(matrix4.compose(undefined, undefined, { x: 2, y: 3, z: 4 }))).toEqual([
            2, 0, 0, 0, 0, 3, 0, 0, 0, 0, 4, 0, 0, 0, 0, 1,
        ]);
    });

    it("scales, then rotates, then translates", () => {
        const transform = matrix4.compose({ x: 10, y: 0, z: 0 }, quaternion.fromAxisAngleRadians(Z, Math.PI / 2), { x: 2, y: 1, z: 1 });

        // (1, 0, 0) is scaled to (2, 0, 0), turned to (0, 2, 0), moved to (10, 2, 0).
        expect(cartesian3.equals(matrix4.transformPoint(transform, { x: 1, y: 0, z: 0 }), { x: 10, y: 2, z: 0 }, 1e-14)).toBe(true);
        expect(cartesian3.equals(matrix4.transformDirection(transform, { x: 1, y: 0, z: 0 }), { x: 0, y: 2, z: 0 }, 1e-14)).toBe(true);
        expect(matrix4.translation(transform)).toEqual({ x: 10, y: 0, z: 0 });
    });

    it("decomposes what it composed", () => {
        const position = { x: -3, y: 5, z: 0.5 };
        const orientation = quaternion.fromYawPitchRollRadians(2.5, -1.2, 0.7);
        const scale = { x: 2, y: 0.5, z: 3 };
        const outPosition = cartesian3.create();
        const outOrientation = quaternion.create();
        const outScale = cartesian3.create();

        expect(matrix4.decompose(matrix4.compose(position, orientation, scale), outPosition, outOrientation, outScale)).toBe(true);
        expect(outPosition).toEqual(position);
        expect(cartesian3.equals(outScale, scale, 1e-14)).toBe(true);
        expect(Math.abs(quaternion.dot(outOrientation, orientation))).toBeCloseTo(1, 14);
    });

    it("recovers the rotation on every branch of the extraction", () => {
        const half = Math.PI;
        for (const axis of [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, Z, { x: 1, y: 1, z: 1 }]) {
            for (const angle of [0.1, half * 0.5, half * 0.999, half]) {
                const orientation = quaternion.fromAxisAngleRadians(axis, angle);
                const out = quaternion.create();

                expect(matrix4.decompose(matrix4.compose(undefined, orientation), undefined, out)).toBe(true);
                expect(Math.abs(quaternion.dot(out, orientation))).toBeCloseTo(1, 12);
            }
        }
    });

    it("reports a reflection as a negative first scale, and a zero scale as a failure", () => {
        const scale = cartesian3.create();
        const orientation = quaternion.create();
        const mirrored = matrix4.compose(undefined, undefined, { x: -2, y: 3, z: 4 });

        expect(matrix4.decompose(mirrored, undefined, orientation, scale)).toBe(true);
        expect(scale).toEqual({ x: -2, y: 3, z: 4 });
        expect(Math.abs(orientation.w)).toBeCloseTo(1, 14);

        const flat = matrix4.compose({ x: 1, y: 2, z: 3 }, undefined, { x: 1, y: 0, z: 1 });
        const position = cartesian3.create();
        expect(matrix4.decompose(flat, position, undefined, scale)).toBe(false);
        expect(position).toEqual({ x: 1, y: 2, z: 3 });
        expect(scale).toEqual({ x: 1, y: 0, z: 1 });
    });

    it("multiplies with the right operand applied first", () => {
        const parent = matrix4.compose({ x: 10, y: 0, z: 0 }, quaternion.fromAxisAngleRadians(Z, Math.PI / 2));
        const child = matrix4.compose({ x: 1, y: 0, z: 0 });
        const world = matrix4.multiply(parent, child);
        const point = { x: 0, y: 0, z: 5 };

        const direct = matrix4.transformPoint(world, point);
        const sequential = matrix4.transformPoint(parent, matrix4.transformPoint(child, point));

        expect(cartesian3.equals(direct, sequential, 1e-14)).toBe(true);
        expect(cartesian3.equals(matrix4.translation(world), { x: 10, y: 1, z: 0 }, 1e-14)).toBe(true);
    });

    it("accepts either operand as the target of a product", () => {
        const a = matrix4.compose({ x: 1, y: 2, z: 3 }, quaternion.fromYawPitchRollRadians(0.3, 0.2, 0.1), { x: 2, y: 2, z: 2 });
        const b = matrix4.compose({ x: -4, y: 0, z: 1 }, quaternion.fromYawPitchRollRadians(-1, 0.5, 2));
        const expected = matrix4.multiply(a, b);

        const left = matrix4.copy(a);
        matrix4.multiply(left, b, left);
        const right = matrix4.copy(b);
        matrix4.multiply(a, right, right);

        expect(matrix4.equals(left, expected)).toBe(true);
        expect(matrix4.equals(right, expected)).toBe(true);
    });

    it("inverts, in place if asked, and refuses a singular matrix", () => {
        const transform = matrix4.compose({ x: 1, y: -2, z: 3 }, quaternion.fromYawPitchRollRadians(0.3, 0.2, 0.1), { x: 2, y: 0.5, z: 4 });
        const inverse = matrix4.invert(transform);

        expect(inverse).toBeDefined();
        expect(matrix4.equals(matrix4.multiply(transform, inverse!), IDENTITY, 1e-14)).toBe(true);
        expect(matrix4.equals(matrix4.multiply(inverse!, transform), IDENTITY, 1e-14)).toBe(true);

        const inPlace = matrix4.copy(transform);
        expect(matrix4.invert(inPlace, inPlace)).toBe(inPlace);
        expect(matrix4.equals(inPlace, inverse!)).toBe(true);

        const singular = matrix4.compose(undefined, undefined, { x: 1, y: 0, z: 1 });
        const untouched = matrix4.copy(transform);
        expect(matrix4.invert(singular, untouched)).toBeUndefined();
        expect(matrix4.equals(untouched, transform)).toBe(true);
    });

    it("works on plain arrays as well as typed arrays", () => {
        const plain = matrix4.compose({ x: 1, y: 2, z: 3 }, undefined, undefined, new Array<number>(16).fill(0));

        expect(Array.isArray(plain)).toBe(true);
        expect(matrix4.equals(plain, matrix4.compose({ x: 1, y: 2, z: 3 }))).toBe(true);
        expect(matrix4.equals(plain, IDENTITY)).toBe(false);
        expect(matrix4.equals(plain, IDENTITY, 3)).toBe(true);
    });
});
