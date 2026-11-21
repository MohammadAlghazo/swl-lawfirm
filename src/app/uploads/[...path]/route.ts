import { NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import { existsSync } from "fs";

export const runtime = "nodejs";

const MIME_TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const pathSegments = (await params).path;
    if (!pathSegments || pathSegments.length === 0) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const uploadsDir = path.resolve(process.cwd(), "public", "uploads");
    const requestedPath = path.resolve(uploadsDir, ...pathSegments);

    const relativePath = path.relative(uploadsDir, requestedPath);
    if (!relativePath || relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    if (!existsSync(requestedPath)) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const stat = await fs.stat(requestedPath);
    if (!stat.isFile()) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const ext = path.extname(requestedPath).toLowerCase();
    const contentType = MIME_TYPES[ext];
    if (!contentType) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const fileBuffer = await fs.readFile(requestedPath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": stat.size.toString(),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Uploads Route Handler error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
