import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function GET() {
  try {
    const songs = await db.song.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(songs);
  } catch {
    return NextResponse.json({ error: "Error fetching songs" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const title = (formData.get("title") as string) || "Sin título";
    const artist = (formData.get("artist") as string) || "Desconocido";
    const album = formData.get("album") as string | null;
    const audioFile = formData.get("audio") as File | null;
    const coverFile = formData.get("cover") as File | null;

    if (!audioFile) {
      return NextResponse.json({ error: "Audio file required" }, { status: 400 });
    }

    // Save audio
    const audioExt = audioFile.name.split(".").pop() || "mp3";
    const audioName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${audioExt}`;
    const audioBuffer = Buffer.from(await audioFile.arrayBuffer());
    await writeFile(path.join(process.cwd(), "public", "audio", audioName), audioBuffer);
    const audioUrl = `/audio/${audioName}`;

    // Save cover
    let coverUrl = "";
    if (coverFile) {
      const coverExt = coverFile.name.split(".").pop() || "jpg";
      const coverName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${coverExt}`;
      const coverBuffer = Buffer.from(await coverFile.arrayBuffer());
      await writeFile(path.join(process.cwd(), "public", "covers", coverName), coverBuffer);
      coverUrl = `/covers/${coverName}`;
    }

    // Get duration (rough estimate from file size for now, frontend will update)
    const duration = 0;

    const song = await db.song.create({
      data: { title, artist, album, cover: coverUrl, audio: audioUrl, duration, plays: 0 },
    });

    return NextResponse.json(song, { status: 201 });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { id } = await req.json();
    await db.song.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
