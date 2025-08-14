import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';

const UpdatePlatformSchema = z.object({
  name: z.string().min(1).max(32),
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

function parseId(params) {
  const id = Number(params?.id);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

export async function GET(_req, { params }) {
  const id = parseId(params);
  if (!id) return NextResponse.json({ error: 'ID inválido' }, { status: 400 });

  try {
    const platform = await prisma.platform.findUnique({ where: { id } });
    if (!platform) return NextResponse.json({ error: 'Plataforma no encontrada' }, { status: 404 });
    return NextResponse.json({ platform }, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Error al obtener la plataforma' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  if (!requireAuth()) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const id = parseId(params);
  if (!id) return NextResponse.json({ error: 'ID inválido' }, { status: 400 });

  try {
    const body = await request.json();
    const { name } = UpdatePlatformSchema.parse(body);

    const platform = await prisma.platform.update({
      where: { id },
      data: { name },
    });

    return NextResponse.json({ platform }, { status: 200 });
  } catch (err) {
    if (err?.name === 'ZodError') {
      return NextResponse.json({ error: 'Datos inválidos', details: err.issues }, { status: 422 });
    }
    if (err?.code === 'P2025') {
      return NextResponse.json({ error: 'Plataforma no encontrada' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Error al actualizar plataforma' }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  if (!requireAuth()) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const id = parseId(params);
  if (!id) return NextResponse.json({ error: 'ID inválido' }, { status: 400 });

  try {
    await prisma.platform.delete({ where: { id } });
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    if (err?.code === 'P2003') {
      return NextResponse.json(
        { error: 'No se puede eliminar: existen juegos asociados a esta plataforma' },
        { status: 409 }
      );
    }
    if (err?.code === 'P2025') {
      return NextResponse.json({ error: 'Plataforma no encontrada' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Error al eliminar plataforma' }, { status: 500 });
  }
}