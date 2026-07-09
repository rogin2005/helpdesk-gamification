// src/app/tickets/[id]/page.tsx
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";

interface TicketDetailPageProps {
  params: {
    id: string;
  };
}

export default async function TicketDetailPage({ params }: TicketDetailPageProps) {

  const { id } = await params;

  const ticketId = parseInt(id);

  if (isNaN(ticketId)) {
    notFound();
  }

  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      category: true,
      agent: true,
    },
  });

  if (!ticket) {
    notFound();
  }

  return (
    <main className="max-w-3xl mx-auto p-8">
      <h1 className="text-3xl font-bold mb-6">📄 Chamado #{ticket.id}</h1>

      <div className="bg-white shadow rounded-lg p-6 space-y-4">
        <div>
          <h2 className="text-xl font-semibold">{ticket.title}</h2>
          <p className="text-gray-600">{ticket.description}</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="font-medium">Categoria:</span> {ticket.category.name}
          </div>
          <div>
            <span className="font-medium">Impacto:</span>{" "}
            {ticket.impact === "individual"
              ? "Individual"
              : ticket.impact === "sector"
              ? "Setor"
              : "Empresa"}
          </div>
          <div>
            <span className="font-medium">Atendente:</span>{" "}
            {ticket.agent?.name || "Não atribuído"}
          </div>
          <div>
            <span className="font-medium">Status:</span>{" "}
            <span
              className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
              ${
                ticket.status === "open"
                  ? "bg-red-100 text-red-800"
                  : ticket.status === "in_progress"
                  ? "bg-yellow-100 text-yellow-800"
                  : ticket.status === "resolved"
                  ? "bg-green-100 text-green-800"
                  : "bg-gray-100 text-gray-800"
              }`}
            >
              {ticket.status === "open"
                ? "Aberto"
                : ticket.status === "in_progress"
                ? "Em andamento"
                : ticket.status === "resolved"
                ? "Resolvido"
                : "Fechado"}
            </span>
          </div>
          <div>
            <span className="font-medium">Complexidade (Sistema):</span>{" "}
            {ticket.systemWeight}
          </div>
          <div>
            <span className="font-medium">Complexidade (Atendente):</span>{" "}
            {ticket.attendantComplexity}
          </div>
          <div>
            <span className="font-medium">SLA:</span>{" "}
            {ticket.slaDeadline
              ? new Date(ticket.slaDeadline).toLocaleString()
              : "—"}
          </div>
          <div>
            <span className="font-medium">Criado em:</span>{" "}
            {new Date(ticket.createdAt).toLocaleString()}
          </div>
        </div>

        <div className="pt-4">
          <Link
            href="/tickets"
            className="text-blue-600 hover:underline"
          >
            ← Voltar para lista
          </Link>
        </div>
      </div>
    </main>
  );
}