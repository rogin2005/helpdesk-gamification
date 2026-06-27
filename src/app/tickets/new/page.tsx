import { createTicket } from '@/actions/tickets'

export default function NewTicketPage() {
  return (
    <form action={createTicket} className="space-y-4">
      <input type="text" name="title" placeholder="Título" required />
      <textarea name="description" placeholder="Descrição" required />
      <select name="categoryId" required>
        <option value="">Selecione...</option>
        <option value="1">Rede</option>
        <option value="2">Hardware</option>
        <option value="3">Software</option>
      </select>
      <select name="impact" required>
        <option value="individual">Individual</option>
        <option value="sector">Setor</option>
        <option value="company">Empresa</option>
      </select>
      <button type="submit">Criar Chamado</button>
    </form>
  )
}