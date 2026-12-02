import { CLASSE_DA_PAGINA } from "@/lib/pagina"
import { CentralClient } from "./central-client"

export const metadata = { title: "Central de ajuda" }

// B64-01: página inicial da central de ajuda. O conteúdo é fixo (src/lib/ajuda).
export default function CentralDeAjudaPage() {
  return (
    <div className={CLASSE_DA_PAGINA}>
      <div className="flex max-w-3xl flex-col gap-6">
        <header className="flex flex-col gap-1.5">
          <h1 className="text-[26px] font-semibold leading-tight tracking-tight">Central de ajuda</h1>
          <p className="text-sm text-muted-foreground">
            Passo a passo para usar o CRM no dia a dia. Escolha um assunto ou procure por uma palavra.
          </p>
        </header>
        <CentralClient />
      </div>
    </div>
  )
}
