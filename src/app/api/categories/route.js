import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';

const CategorySchema = z.object({
  name: z.string().min(1).max(32),
});

function getUserFromCookie() {
  const token = cookies().get('token')?.value;
  if (!token) return null;
  try {
    verifyToken(token);
    return true;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json({ categories }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ error: 'Error al obtener categorías' }, { status: 500 });
  }
}

export async function POST(request) {
  const user = getUserFromCookie();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  try {
    const body = await request.json();
    const { name } = CategorySchema.parse(body);

    const category = await prisma.category.create({
      data: { name },
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    if (err?.name === 'ZodError') {
      return NextResponse.json({ error: 'Datos inválidos', details: err.issues }, { status: 422 });
    }
    return NextResponse.json({ error: 'Error al crear categoría' }, { status: 500 });
  }
}