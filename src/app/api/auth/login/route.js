import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyPassword, signToken, cookieOptions } from '@/lib/auth';

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(100),
});

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password } = LoginSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
    }

    const ok = await verifyPassword(password, user.password);
    if (!ok) {
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
    }

    const publicUser = { id: user.id, email: user.email, fullname: user.fullname };
    const token = signToken({ sub: user.id, email: user.email, fullname: user.fullname });
    const res = NextResponse.json({ user: publicUser }, { status: 200 });
    res.cookies.set('token', token, cookieOptions);
    return res;
  } catch (err) {
    console.error('Login error:', err); 
    if (err?.name === 'ZodError') {
      return NextResponse.json({ error: 'Datos inválidos', details: err.issues }, { status: 422 });
    }
    return NextResponse.json({ error: 'Error en login' }, { status: 500 });
  }
}