"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

interface CreateTicketInput {
  title: string;
  description: string;
  categoryId: number;
  impact: "individual" | "sector" | "company";
}

export async function createTicket(data: CreateTicketInput) {
  try {
    // Buscar categoria
    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
    });

    if (!category) {
      throw new Error("Categoria não encontrada.");
    }

    // Calcular systemWeight
    const impactMultiplier = {
      individual: 1,
      sector: 1.5,
      company: 2,
    };
    const systemWeight = Math.round(
      category.baseWeight * impactMultiplier[data.impact]
    );

    // Buscar atendente com menos chamados abertos
    const agents = await prisma.agent.findMany({
      include: {
        _count: {
          select: {
            tickets: {
              where: {
                status: {
                  notIn: ["resolved", "closed"],
                },
              },
            },
          },
        },
      },
    });

    if (agents.length === 0) {
      throw new Error("Nenhum atendente disponível.");
    }

    // Ordenar por quantidade de chamados abertos (crescente)
    const sortedAgents = agents.sort(
      (a, b) => a._count.tickets - b._count.tickets
    );
    const selectedAgent = sortedAgents[0];
    const activeTicketsCount = selectedAgent._count.tickets;

    // Calcular SLA
    const baseTimeHours = 4;
    const complexityFactor = 1 + (systemWeight - 5) * 0.1;
    const capacityThreshold = 0.7;
    const loadRatio = activeTicketsCount / selectedAgent.maxCapacity;
    let loadBonus = 0;
    if (loadRatio > capacityThreshold) {
      loadBonus = (loadRatio - capacityThreshold) * 2;
    }
    const slaHours = baseTimeHours * complexityFactor + loadBonus;
    const slaDeadline = new Date(Date.now() + slaHours * 60 * 60 * 1000);

    // Criar ticket
    const ticket = await prisma.ticket.create({
      data: {
        title: data.title,
        description: data.description,
        impact: data.impact,
        categoryId: data.categoryId,
        systemWeight: systemWeight,
        attendantComplexity: 3,
        slaDeadline: slaDeadline,
        assignedTo: selectedAgent.id,
        status: "open",
      },
      include: {
        category: true,
        agent: true,
      },
    });

    revalidatePath("/");
    return { success: true, ticket };
  } catch (error) {
    console.error("Erro ao criar chamado:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    };
  }
}


export async function getTickets() {
  try {
    const tickets = await prisma.ticket.findMany({
      include: {
        category: true,
        agent: true,
      },
      orderBy: {
        createdAt: 'desc', // mais recentes primeiro
      },
    });
    return { success: true, tickets };
  } catch (error) {
    console.error("Erro ao buscar chamados:", error);
    return { success: false, error: "Erro ao carregar chamados" };
  }
}
