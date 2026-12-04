import { defineConfig } from "tsup";

export default defineConfig({
    entry: {
        index: "src/index.ts",
        cartesian3: "src/cartesian3.ts",
        quaternion: "src/quaternion.ts",
        matrix4: "src/matrix4.ts",
        pose: "src/pose.ts",
    },
    format: ["esm"],
    target: "es2022",
    dts: true,
    sourcemap: true,
    clean: true,
    splitting: true,
    treeshake: true,
});
