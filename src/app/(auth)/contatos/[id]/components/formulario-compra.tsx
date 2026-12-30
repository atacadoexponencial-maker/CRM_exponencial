"use client"

// O formulário da compra do contato: os campos, a validação da tela e o envio. Usado
// pelo "Registrar compra" (ficha do contato e painel do card) e pela janela do
// movimento para Ganho (B66-04). A validação de verdade é de quem recebe, no servidor.

import { useId, useState, type ReactNode } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  esquemaCompra,
  FORMAS_PAGAMENTO,
  ROTULO_FORMA_PAGAMENTO,
  type CompraEntrada,
  type CompraValidada,
} from "@/lib/compras"

// Mesmo estilo do <select> de Tipo/ICP do perfil.
const SELECT_CLASS =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"

interface FormularioCompraProps {
  /** Usuários ativos da empresa para o seletor de atendente (B30-01). */
  atendentes?: Array<{ id: string; nome: string }>
  /** Quem vem marcado (atendente do contato, senão quem registra). */
  atendenteSugeridoId?: string | null
  /** Dia que vem preenchido (`aaaa-mm-dd`); vazio quando a pessoa escolhe. */
  dataInicial?: string
  /** Manda o texto cru dos campos; devolve o erro do servidor, se houver. */
  onEnviar: (entrada: CompraEntrada) => Promise<{ erro?: string }>
  /** O botão de cancelar, de quem hospeda o formulário. */
  cancelar: ReactNode
  rotuloSalvar?: string
}

export function FormularioCompra({ atendentes = [], atendenteSugeridoId = null, dataInicial = "", onEnviar, cancelar, rotuloSalvar = "Salvar" }: FormularioCompraProps) {
  const prefixo = useId()
  const [erroGeral, setErroGeral] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<CompraEntrada, unknown, CompraValidada>({
    resolver: zodResolver(esquemaCompra),
    defaultValues: { data: dataInicial, valor: "", pecas: "", desconto: "", formaPagamento: "", atendenteId: atendenteSugeridoId ?? "" },
  })

  async function enviar() {
    setErroGeral(null)
    const resultado = await onEnviar(getValues())
    if (resultado.erro) setErroGeral(resultado.erro)
  }

  return (
    <form onSubmit={handleSubmit(enviar)} className="flex flex-col gap-4">
      {erroGeral && (
        <p className="rounded-md bg-erro-fundo px-3 py-2 text-sm text-erro">
          {erroGeral}
        </p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${prefixo}-data-compra`}>Data</Label>
          <Input
            id={`${prefixo}-data-compra`}
            type="date"
            aria-invalid={!!errors.data}
            {...register("data")}
          />
          {errors.data && <p className="text-sm text-erro">{errors.data.message}</p>}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${prefixo}-valor-compra`}>Valor pago (R$)</Label>
          <Input
            id={`${prefixo}-valor-compra`}
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0,00"
            aria-invalid={!!errors.valor}
            {...register("valor")}
          />
          {errors.valor && <p className="text-sm text-erro">{errors.valor.message}</p>}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${prefixo}-pecas-compra`}>Peças</Label>
          <Input
            id={`${prefixo}-pecas-compra`}
            type="number"
            step="1"
            min="0"
            placeholder="Opcional"
            aria-invalid={!!errors.pecas}
            {...register("pecas")}
          />
          {errors.pecas && <p className="text-sm text-erro">{errors.pecas.message}</p>}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${prefixo}-desconto-compra`}>Desconto (R$)</Label>
          <Input
            id={`${prefixo}-desconto-compra`}
            type="number"
            step="0.01"
            min="0"
            placeholder="Opcional"
            aria-invalid={!!errors.desconto}
            {...register("desconto")}
          />
          {errors.desconto && <p className="text-sm text-erro">{errors.desconto.message}</p>}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${prefixo}-forma-pagamento-compra`}>Forma de pagamento</Label>
        <select
          id={`${prefixo}-forma-pagamento-compra`}
          className={SELECT_CLASS}
          aria-invalid={!!errors.formaPagamento}
          {...register("formaPagamento")}
        >
          <option value="">Não informada</option>
          {FORMAS_PAGAMENTO.map((f) => (
            <option key={f} value={f}>{ROTULO_FORMA_PAGAMENTO[f]}</option>
          ))}
        </select>
        {errors.formaPagamento && <p className="text-sm text-erro">{errors.formaPagamento.message}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${prefixo}-atendente-compra`}>Atendente responsável pela venda</Label>
        <select
          id={`${prefixo}-atendente-compra`}
          className={SELECT_CLASS}
          {...register("atendenteId")}
        >
          <option value="">Sem atendente</option>
          {atendentes.map((a) => (
            <option key={a.id} value={a.id}>{a.nome}</option>
          ))}
        </select>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        {cancelar}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : rotuloSalvar}
        </Button>
      </div>
    </form>
  )
}
