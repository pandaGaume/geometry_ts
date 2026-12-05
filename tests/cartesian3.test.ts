import { describe, expect, it } from "vitest";

import { cartesian3 } from "../src";

describe("cartesian3", () => {
    it("adds, subtracts and scales into an optional target", () => {
        const a = { x: 1, y: 2, z: 3 };
        const b = { x: 4, y: -5, z: 6 };
        const target = cartesian3.create();

        expect(cartesian3.add(a, b)).toEqual({ x: 5, y: -3, z: 9 });
        expect(cartesian3.subtract(a, b, target)).toBe(target);
        expect(target).toEqual({ x: -3, y: 7, z: -3 });
        expect(cartesian3.scale(a, 2)).toEqual({ x: 2, y: 4, z: 6 });
        expect(cartesian3.multiply(a, b)).toEqual({ x: 4, y: -10, z: 18 });
        expect(cartesian3.negate(a)).toEqual({ x: -1, y: -2, z: -3 });
    });

    it("accepts an operand as the target", () => {
        const a = { x: 1, y: 2, z: 3 };
        const b = { x: 0, y: 0, z: 1 };

        cartesian3.cross(a, b, a);
        expect(a).toEqual({ x: 2, y: -1, z: 0 });
    });

    it("computes right-handed products", () => {
        const x = { x: 1, y: 0, z: 0 };
        const y = { x: 0, y: 1, z: 0 };

        expect(cartesian3.cross(x, y)).toEqual({ x: 0, y: 0, z: 1 });
        expect(cartesian3.dot(x, y)).toBe(0);
        expect(cartesian3.dot({ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6 })).toBe(32);
    });

    it("measures lengths and distances", () => {
        const a = { x: 3, y: 4, z: 12 };

        expect(cartesian3.length(a)).toBe(13);
        expect(cartesian3.lengthSquared(a)).toBe(169);
        expect(cartesian3.distance(a, { x: 0, y: 0, z: 12 })).toBe(5);
        expect(cartesian3.distanceSquared(a, { x: 0, y: 0, z: 12 })).toBe(25);
    });

    it("normalizes, and leaves a zero vector at zero", () => {
        expect(cartesian3.length(cartesian3.normalize({ x: 3, y: 4, z: 12 }))).toBeCloseTo(1, 15);
        expect(cartesian3.normalize({ x: 0, y: 0, z: 0 })).toEqual({ x: 0, y: 0, z: 0 });
        // Each component is divided by the length: multiplying by its inverse would differ in the last bit here.
        const length = Math.hypot(3, 3, 6);
        expect(cartesian3.normalize({ x: 3, y: 3, z: 6 })).toEqual({ x: 3 / length, y: 3 / length, z: 6 / length });
        const operand = { x: 3, y: 3, z: 6 };
        expect(cartesian3.normalize(operand, operand)).toEqual({ x: 3 / length, y: 3 / length, z: 6 / length });
    });

    it("interpolates and compares with a tolerance", () => {
        const a = { x: 0, y: 10, z: -2 };
        const b = { x: 4, y: 20, z: 2 };

        expect(cartesian3.lerp(a, b, 0.25)).toEqual({ x: 1, y: 12.5, z: -1 });
        expect(cartesian3.equals(a, { x: 0.0005, y: 10, z: -2 })).toBe(false);
        expect(cartesian3.equals(a, { x: 0.0005, y: 10, z: -2 }, 1e-3)).toBe(true);
        expect(cartesian3.equals(a, { x: Number.NaN, y: 10, z: -2 }, 1)).toBe(false);
    });

    it("recognizes plain coordinates", () => {
        expect(cartesian3.isCartesian3({ x: 1, y: 2, z: 3 })).toBe(true);
        expect(cartesian3.isCartesian3({ x: 1, y: 2, z: 3, w: 4 })).toBe(true);
        expect(cartesian3.isCartesian3({ x: 1, y: 2 })).toBe(false);
        expect(cartesian3.isCartesian3({ x: "1", y: 2, z: 3 })).toBe(false);
        expect(cartesian3.isCartesian3(null)).toBe(false);
        expect(cartesian3.copy({ x: 1, y: 2, z: 3 })).toEqual({ x: 1, y: 2, z: 3 });
    });
});
