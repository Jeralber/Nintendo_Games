import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';

const UpdateCategorySchema = z.object({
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
    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) return NextResponse.json({ error: 'Categoría no encontrada' }, { status: 404 });
    return NextResponse.json({ category }, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Error al obtener la categoría' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  if (!requireAuth()) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const id = parseId(params);
  if (!id) return NextResponse.json({ error: 'ID inválido' }, { status: 400 });

  try {
    const body = await request.json();
    const { name } = UpdateCategorySchema.parse(body);

    const category = await prisma.category.update({
      where: { id },
      data: { name },
    });

    return NextResponse.json({ category }, { status: 200 });
  } catch (err) {
    if (err?.name === 'ZodError') {
      return NextResponse.json({ error: 'Datos inválidos', details: err.issues }, { status: 422 });
    }
    if (err?.code === 'P2025') {
      return NextResponse.json({ error: 'Categoría no encontrada' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Error al actualizar categoría' }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  if (!requireAuth()) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const id = parseId(params);
  if (!id) return NextResponse.json({ error: 'ID inválido' }, { status: 400 });

  try {
    await prisma.category.delete({ where: { id } });
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    if (err?.code === 'P2025') {
      return NextResponse.json({ error: 'Categoría no encontrada' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Error al eliminar categoría' }, { status: 500 });
  }
}