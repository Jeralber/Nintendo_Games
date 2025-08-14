import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';

const GameSchema = z.object({
  title: z.string().min(1).max(32),
  platform_id: z.number().int().min(1),
  category_id: z.number().int().min(1),
  cover: z.string().max(64).optional().default(''),
  year: z.number().int().min(1970).max(new Date().getFullYear() + 5),
});

function getUserFromCookie() {
  const token = cookies().get('token')?.value;
  if (!token) return null;
  try {
    const payload = verifyToken(token);
    return { id: Number(payload.sub) };
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const games = await prisma.game.findMany({
      include: {
        platform: true,
        category: true,
      },
      orderBy: { id: 'desc' },
    });
    return NextResponse.json({ games }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ error: 'Error al obtener juegos' }, { status: 500 });
  }
}

export async function POST(request) {
  const user = getUserFromCookie();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  try {
    const body = await request.json();
    const parsed = GameSchema.parse(body);

    const game = await prisma.game.create({
      data: {
        title: parsed.title,
        platform_id: parsed.platform_id,
        category_id: parsed.category_id,
        cover: parsed.cover,
        year: parsed.year,
      },
      include: {
        platform: true,
        category: true,
      },
    });

    return NextResponse.json({ game }, { status: 201 });
  } catch (err) {
    if (err?.name === 'ZodError') {
      return NextResponse.json({ error: 'Datos inválidos', details: err.issues }, { status: 422 });
    }
    return NextResponse.json({ error: 'Error al crear juego' }, { status: 500 });
  }
}