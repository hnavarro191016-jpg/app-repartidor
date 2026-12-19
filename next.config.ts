import type { NextConfig } from "next";
import fs from "fs";
import path from "path";

const hasLocalNodeModules = fs.existsSync(path.resolve(__dirname, "node_modules"));
const hasParentNodeModules = fs.existsSync(path.resolve(__dirname, "..", "node_modules"));

const nextConfig: NextConfig =
  !hasLocalNodeModules && hasParentNodeModules
    ? {
        turbopack: {
          root: path.resolve(__dirname, ".."),
        },
      }
    : {};

export default nextConfig;
