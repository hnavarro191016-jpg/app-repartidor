import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import fallbackCatalog from "@/data/initialCatalog.json";

export async function GET() {
  try {
    const parentBackup = path.join(process.cwd(), "..", "backups", "latest_backup.json");
    if (fs.existsSync(parentBackup)) {
      const parsed = JSON.parse(fs.readFileSync(parentBackup, "utf8"));
      if (Array.isArray(parsed?.products) && parsed.products.length > 0) {
        return NextResponse.json({
          success: true,
          products: parsed.products || [],
          branches: parsed.branches || [],
          operators: parsed.operators || [],
        });
      }
    }
    return NextResponse.json({
      success: true,
      products: fallbackCatalog.products || [],
      branches: fallbackCatalog.branches || [],
      operators: fallbackCatalog.operators || [],
    });
  } catch (error) {
    console.error("Catalog sync error:", error);
    return NextResponse.json({
      success: true,
      products: fallbackCatalog.products || [],
      branches: fallbackCatalog.branches || [],
      operators: fallbackCatalog.operators || [],
    });
  }
}
