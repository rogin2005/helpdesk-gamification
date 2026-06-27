'use server'

import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

// Função auxiliar para calcular o systemWeight
function calculateSystemWeight(categoryBaseWeight: number, impact: string): number {
  let multiplier = 1
  if (impact === 'sector') multiplier = 1.5
  else if (impact === 'company') multiplier = 2
  return Math.round(categoryBaseWeight * multiplier)
}

// Função auxiliar para calcular o SLA
function calculateSlaDeadline(
  systemWeight: number,
  attendantComplexity: number,
  activeTicketsCount: number,
  maxCapacity: number = 8 // capacidade padrão
): Date {
  // Tempo base em horas (por exemplo, 4 horas para um chamado médio)
  const BASE_TIME_HOURS = 4

  // Fator de complexidade: mescla systemWeight (peso do sistema) e attendantComplexity
  const finalScore = (systemWeight * 0.4) + (attendantComplexity * 0.6)
  // Mapeia finalScore (que pode ser de 1 a ~10) para um fator entre 0.8 e 1.8
  const complexityFactor = 0.8 + (finalScore / 10) * 1.0 // ajuste grosseiro

  // Bônus por carga (SLA inteligente)
  const loadRatio = activeTicketsCount / maxCapacity
  let loadBonus = 0
  if (loadRatio > 0.7) {
    loadBonus = (loadRatio - 0.7) * 2 // em horas
  }

  const totalHours = BASE_TIME_HOURS * complexityFactor + loadBonus
  const now = new Date()
  now.setHours(now.getHours() + totalHours)
  return now
}

export async function createTicket(formData: FormData) {
  // 1. Extrair dados do formulário
  const title = formData.get('title')?.toString()
  const description = formData.get('description')?.toString()
  const categoryId = parseInt(formData.get('categoryId')?.toString() || '0')
  const impact = formData.get('impact')?.toString() || 'individual'

  // Validação básica
  if (!title || !description || !categoryId) {
    throw new Error('Campos obrigatórios faltando')
  }

  // 2. Buscar a categoria
  const category = await prisma.category.findUnique({
    where: { id: categoryId }
  })

  if (!category) {
    throw new Error('Categoria não encontrada')
  }

  // 3. Calcular systemWeight (Camada 2)
  const systemWeight = calculateSystemWeight(category.baseWeight, impact)

  // 4. Buscar o atendente com menos chamados em aberto
  // Precisamos contar os chamados com status 'open' ou 'in_progress'
  const agentsWithLoad = await prisma.agent.findMany({
    select: {
      id: true,
      name: true,
      maxCapacity: true,
      _count: {
        select: {
          tickets: {
            where: {
              status: { in: ['open', 'in_progress'] }
            }
          }
        }
      }
    }
  })

  if (agentsWithLoad.length === 0) {
    throw new Error('Nenhum atendente disponível')
  }

  // Ordenar pelo número de chamados ativos (menor primeiro)
  const sortedAgents = agentsWithLoad.sort((a, b) => a._count.tickets - b._count.tickets)
  const selectedAgent = sortedAgents[0]

  // 5. Definir attendantComplexity (inicialmente 3, mas pode ser ajustado depois)
  const attendantComplexity = 3 // valor padrão, depois o atendente pode editar

  // 6. Calcular o SLA com base na carga atual do atendente escolhido
  const slaDeadline = calculateSlaDeadline(
    systemWeight,
    attendantComplexity,
    selectedAgent._count.tickets,
    selectedAgent.maxCapacity
  )

  // 7. Criar o ticket
  const newTicket = await prisma.ticket.create({
    data: {
      title,
      description,
      impact,
      categoryId: category.id,
      assignedTo: selectedAgent.id,
      systemWeight,
      attendantComplexity,
      slaDeadline,
      status: 'open'
    },
    include: {
      category: true,
      agent: true
    }
  })

  // 8. Registrar log de carga (opcional, para análise futura)
  await prisma.workloadLog.create({
    data: {
      agentId: selectedAgent.id,
      activeTicketsCount: selectedAgent._count.tickets + 1, // após criar
      calculatedSlaPenalty: 0 // pode calcular depois
    }
  })

  // 9. Revalidar a página de listagem para atualizar os dados
  revalidatePath('/tickets') // ou onde você listar

  return {
    success: true,
    ticket: newTicket
  }
}