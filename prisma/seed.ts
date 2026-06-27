import { PrismaClient } from "../src/generated/prisma/client";
import "dotenv/config";

const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL,
});

async function main() {
  console.log("🌱 Iniciando seed...");

  // Cria categorias iniciais
  const categories = await prisma.category.createMany({
    data: [
      { name: "Rede", baseWeight: 5 },
      { name: "Hardware", baseWeight: 6 },
      { name: "Software", baseWeight: 4 },
      { name: "Email", baseWeight: 3 },
      { name: "Acesso", baseWeight: 5 },
    ],
    skipDuplicates: true,
  });

  console.log(`✅ ${categories.count} categorias criadas.`);

  // Cria atendentes iniciais
  const agents = await prisma.agent.createMany({
    data: [
      { name: "Carlos Silva", maxCapacity: 8, efficiencyScore: 1000 },
      { name: "Ana Souza", maxCapacity: 10, efficiencyScore: 1200 },
      { name: "Pedro Santos", maxCapacity: 6, efficiencyScore: 900 },
    ],
    skipDuplicates: true,
  });

  console.log(`✅ ${agents.count} atendentes criados.`);

  console.log("🌱 Seed concluído com sucesso!");
}

main()
  .catch((e) => {
    console.error("❌ Erro no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });