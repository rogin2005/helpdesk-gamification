"use client";

import { useState } from "react";
import { createTicket } from "@/actions/tickets";
import Link from "next/link";

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    setResult(null);

    const data = {
      title: formData.get("title") as string,
      description: formData.get("description") as string,
      categoryId: parseInt(formData.get("categoryId") as string),
      impact: formData.get("impact") as "individual" | "sector" | "company",
    };

    try {
      const response = await createTicket(data);
      if (response.success) {
        setResult(response.ticket);
      } else {
        setError(response.error || "Erro ao criar chamado");
      }
    } catch (err) {
      setError("Erro inesperado");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="max-w-2xl mx-auto p-8">

      <h1 className="text-3xl font-bold mb-6">📋 Novo Chamado</h1>

      <form action={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="title" className="block font-medium">
            Título
          </label>
          <input
            type="text"
            name="title"
            id="title"
            required
            className="w-full border rounded px-3 py-2"
            placeholder="Ex: Impressora não funciona"
          />
        </div>

        <div>
          <label htmlFor="description" className="block font-medium">
            Descrição
          </label>
          <textarea
            name="description"
            id="description"
            rows={3}
            required
            className="w-full border rounded px-3 py-2"
            placeholder="Descreva o problema detalhadamente"
          />
        </div>

        <div>
          <label htmlFor="categoryId" className="block font-medium">
            Categoria
          </label>
          <select
            name="categoryId"
            id="categoryId"
            required
            className="w-full border rounded px-3 py-2"
          >
            <option value="1">Rede</option>
            <option value="2">Hardware</option>
            <option value="3">Software</option>
            <option value="4">Email</option>
            <option value="5">Acesso</option>
          </select>
          <small className="text-gray-500">
            (IDs: 1-Rede, 2-Hardware, 3-Software, 4-Email, 5-Acesso)
          </small>
        </div>

        <div>
          <label htmlFor="impact" className="block font-medium">
            Impacto
          </label>
          <select
            name="impact"
            id="impact"
            required
            className="w-full border rounded px-3 py-2"
          >
            <option value="individual">Individual</option>
            <option value="sector">Setor</option>
            <option value="company">Empresa toda</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Criando..." : "Criar Chamado"}
        </button>
      </form>

      <Link href="/tickets" className="text-blue-600 hover:underline block mt-4">
        Ver todos os chamados →
      </Link>

      {error && (
        <div className="mt-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          ❌ {error}
        </div>
      )}

      {result && (
        <div className="mt-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
          <h2 className="font-bold">✅ Chamado criado com sucesso!</h2>
          <pre className="mt-2 text-sm whitespace-pre-wrap">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </main>
  );
}