import { PrismaClient, Role, TourStatus } from '../src/generated/prisma';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Admin123!', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@travelbooking.com' },
    update: {},
    create: {
      email: 'admin@travelbooking.com',
      passwordHash,
      firstName: 'Admin',
      lastName: 'User',
      role: Role.ADMIN,
    },
  });

  const userHash = await bcrypt.hash('User123!', 12);
  await prisma.user.upsert({
    where: { email: 'user@travelbooking.com' },
    update: {},
    create: {
      email: 'user@travelbooking.com',
      passwordHash: userHash,
      firstName: 'Demo',
      lastName: 'Traveler',
      role: Role.USER,
    },
  });

  const tours = [
    {
      slug: 'bali-paradise-7d',
      title: 'Bali Paradise Escape',
      description: 'Seven days exploring temples, rice terraces, and pristine beaches.',
      destination: 'Bali, Indonesia',
      price: 1299.99,
      capacity: 20,
      durationDays: 7,
      status: TourStatus.PUBLISHED,
      searchText: 'bali paradise beach temple indonesia',
    },
    {
      slug: 'tokyo-culture-5d',
      title: 'Tokyo Culture & Cuisine',
      description: 'Experience Shibuya, traditional gardens, and world-class sushi.',
      destination: 'Tokyo, Japan',
      price: 1899.0,
      capacity: 15,
      durationDays: 5,
      status: TourStatus.PUBLISHED,
      searchText: 'tokyo japan culture sushi shibuya',
    },
    {
      slug: 'swiss-alps-adventure',
      title: 'Swiss Alps Adventure',
      description: 'Hiking, scenic trains, and alpine villages in the heart of Switzerland.',
      destination: 'Interlaken, Switzerland',
      price: 2499.5,
      capacity: 12,
      durationDays: 8,
      status: TourStatus.PUBLISHED,
      searchText: 'switzerland alps hiking interlaken adventure',
    },
  ];

  for (const tour of tours) {
    await prisma.tour.upsert({
      where: { slug: tour.slug },
      update: tour,
      create: tour,
    });
  }

  console.log('Seed completed:', { adminId: admin.id });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
