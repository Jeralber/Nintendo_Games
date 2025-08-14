import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';

const PlatformSchema = z.object({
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
    const platforms = await prisma.platform.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json({ platforms }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ error: 'Error al obtener plataformas' }, { status: 500 });
  }
}

export async function POST(request) {
  const user = getUserFromCookie();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  try {
    const body = await request.json();
    const { name } = PlatformSchema.parse(body);

    const platform = await prisma.platform.create({
      data: { name },
    });

    return NextResponse.json({ platform }, { status: 201 });
  } catch (err) {
    if (err?.name === 'ZodError') {
      return NextResponse.json({ error: 'Datos inválidos', details: err.issues }, { status: 422 });
    }
    return NextResponse.json({ error: 'Error al crear plataforma' }, { status: 500 });
  }
}