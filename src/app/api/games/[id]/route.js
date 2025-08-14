import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';

const UpdateGameSchema = z
  .object({
    title: z.string().min(1).max(32).optional(),
    platform_id: z.number().int().min(1).optional(),
    category_id: z.number().int().min(1).optional(),
    cover: z.string().max(64).optional(),
    year: z.number().int().min(1970).max(new Date().getFullYear() + 5).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debe enviar al menos un campo para actualizar',
  });

function requireAuth() {
  const token = cookies().get('token')?.value;
  if (!token) return null;
  try {
    verifyToken(token);
    return true;
  } catch {
    return null;
  }
}

async function parseId(params) {
  const resolvedParams = await params;
  const id = Number(resolvedParams?.id);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

export async function GET(_req, { params }) {
  const id = await parseId(params);
  if (!id) return NextResponse.json({ error: 'ID inválido' }, { status: 400 });

  try {
    const game = await prisma.game.findUnique({
      where: { id },
      include: { platform: true, category: true },
    });
    if (!game) return NextResponse.json({ error: 'Juego no encontrado' }, { status: 404 });
    return NextResponse.json({ game }, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Error al obtener el juego' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  if (!requireAuth()) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const id = await parseId(params);
  if (!id) return NextResponse.json({ error: 'ID inválido' }, { status: 400 });

  try {
    const body = await request.json();
    const data = UpdateGameSchema.parse(body);

    const game = await prisma.game.update({
      where: { id },
      data,
      include: { platform: true, category: true },
    });

    return NextResponse.json({ game }, { status: 200 });
  } catch (err) {
    if (err?.name === 'ZodError') {
      return NextResponse.json({ error: 'Datos inválidos', details: err.issues }, { status: 422 });
    }
    if (err?.code === 'P2025') {
      return NextResponse.json({ error: 'Juego no encontrado' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Error al actualizar juego' }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  if (!requireAuth()) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const id = await parseId(params);
  if (!id) return NextResponse.json({ error: 'ID inválido' }, { status: 400 });

  try {
    await prisma.game.delete({ where: { id } });
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    if (err?.code === 'P2025') {
      return NextResponse.json({ error: 'Juego no encontrado' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Error al eliminar juego' }, { status: 500 });
  }
}