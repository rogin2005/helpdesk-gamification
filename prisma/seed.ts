import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import "dotenv/config";

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Iniciando seed...");

  // 1. Categorias - usando upsert com base no nome (nome é único)
  const categoriesData = [
    { name: "Rede", baseWeight: 5 },
    { name: "Hardware", baseWeight: 6 },
    { name: "Software", baseWeight: 4 },
    { name: "Email", baseWeight: 3 },
    { name: "Acesso", baseWeight: 5 },
  ];

  for (const cat of categoriesData) {
    await prisma.category.upsert({
      where: { name: cat.name }, // nome é único no schema
      update: { baseWeight: cat.baseWeight },
      create: { name: cat.name, baseWeight: cat.baseWeight },
    });
  }
  console.log("✅ Categorias criadas/atualizadas.");

  // 2. Agentes - usando upsert com base no nome (mas como não é único, vamos buscar pelo id)
  // Para simplificar, vamos criar usando createMany com skipDuplicates (se suportado)
  // ou então criar um por um verificando se já existe
  const agentsData = [
    { name: "Carlos Silva", maxCapacity: 8, efficiencyScore: 1000 },
    { name: "Ana Souza", maxCapacity: 10, efficiencyScore: 1200 },
    { name: "Pedro Santos", maxCapacity: 6, efficiencyScore: 900 },
  ];

  // Solução: cria um por um verificando se já existe pelo nome (se não houver unique)
  // Não temos unique no nome, então vamos buscar pelo nome
  for (const agent of agentsData) {
    const existing = await prisma.agent.findFirst({
      where: { name: agent.name },
    });
    if (!existing) {
      await prisma.agent.create({
        data: agent,
      });
    } else {
      // Atualiza se quiser (opcional)
      await prisma.agent.update({
        where: { id: existing.id },
        data: {
          maxCapacity: agent.maxCapacity,
          efficiencyScore: agent.efficiencyScore,
        },
      });
    }
  }
  console.log("✅ Agentes criados/atualizados.");

  console.log("🌱 Seed concluído!");
}

main()
  .catch((e) => {
    console.error("❌ Erro:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());