import { NextResponse } from 'next/server';


export async function POST() {
  return NextResponse.json(
    { error: 'El registro está deshabilitado. Contacte al administrador.' }, 
    { status: 403 }
  );
}
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashPassword, signToken, cookieOptions } from '@/lib/auth';

const RegisterSchema = z.object({
  email: z.string().email(),
  fullname: z.string().min(2).max(32),
  password: z.string().min(6).max(64),
});

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, fullname, password } = RegisterSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'El correo ya está registrado' }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { email, fullname, password: passwordHash },
      select: { id: true, email: true, fullname: true },
    });

    const token = signToken({ sub: user.id, email: user.email, fullname: user.fullname });
    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set('token', token, cookieOptions);
    return res;
  } catch (err) {
    if (err?.name === 'ZodError') {
      return NextResponse.json({ error: 'Datos inválidos', details: err.issues }, { status: 422 });
    }
    return NextResponse.json({ error: 'Error en registro' }, { status: 500 });
  }
}