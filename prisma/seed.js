const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando seeds...');

  // Usuario 
  const adminEmail = 'admin@nintengames.com';
  const adminPassword = 'admin123';

  const existingUser = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existingUser) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    const admin = await prisma.user.create({
      data: {
        fullname: 'Administrador',
        email: adminEmail,
        password: passwordHash,
      },
    });
    console.log('Usuario administrador creado:', admin.email);
  } else {
    console.log(' Usuario administrador ya existe');
  }

  const platforms = [
    'Nintendo Switch',
    'PlayStation 5',
    'Xbox Series X/S',
    'Nintendo 3DS',
    'PlayStation 4',
    'Xbox One',
    'PC',
    'Movil',
  ];
  for (const name of platforms) {
    const existing = await prisma.platform.findFirst({ where: { name } });
    if (!existing) {
      await prisma.platform.create({ data: { name } });
      console.log('Plataforma creada:', name);
    }
  }


  const categories = [
    'Aventura',
    'Acción',
    'RPG',
    'Estrategia',
    'Deportes',
    'Puzzle',
    'Plataformas',
    'Simulación',
    'Rol',
    'Romance',
  ];
  for (const name of categories) {
    const existing = await prisma.category.findFirst({ where: { name } });
    if (!existing) {
      await prisma.category.create({ data: { name } });
      console.log('Categoría creada:', name);
    }
  }

  console.log('Seeds completados');
}

main()
  .catch((e) => {
    console.error('Error en seeds:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });