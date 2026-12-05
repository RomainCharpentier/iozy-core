import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import type { Aplat, LigneAffiche } from './mur'

/**
 * The left column of the wall (maquette `accueil.html`): the one thing to
 * know in a block of colour ("2 sorties t'attendent."), then a few lines,
 * each a way into the page that says more. On a wide screen it stays in
 * place while the wall scrolls by.
 */
export function Affiche({ aplat, lignes }: { aplat: Aplat | null; lignes: LigneAffiche[] }) {
  return (
    <section aria-labelledby="titre-mur" className="flex flex-col lg:sticky lg:top-24 lg:self-start">
      {aplat ? (
        <Link
          to={aplat.lien}
          className="flex flex-col bg-accent p-5 text-accentInk lg:p-7 [container-type:inline-size] transition-[filter] hover:brightness-105"
        >
          <span className="text-[13px] font-bold tracking-[0.16em] uppercase">{aplat.etiquette}</span>
          <h1 id="titre-mur" className="mt-3 font-display font-bold lg:mt-4">
            <span className="sr-only">{`${aplat.grand} ${aplat.petit}`}</span>
            <span aria-hidden="true" className="block text-[clamp(3.5rem,22cqw,8rem)] leading-[0.8] tracking-[-0.06em]">
              {aplat.grand}
            </span>
            <span aria-hidden="true" className="mt-3 block text-xl leading-tight tracking-[-0.02em] lg:mt-5">
              {aplat.petit}
            </span>
          </h1>
          {aplat.detail && <p className="mt-2 text-[15px] leading-snug font-medium">{aplat.detail}</p>}
        </Link>
      ) : (
        <h1 id="titre-mur" className="sr-only">
          Accueil
        </h1>
      )}

      {lignes.length > 0 && (
        <ul className="mt-2">
          {lignes.map((ligne) => (
            <li key={ligne.titre} className="border-b border-lineStrong">
              <Link to={ligne.lien} className="group flex min-h-16 items-center gap-4 py-3.5">
                <span className="min-w-28 shrink-0 font-display text-[1.6rem] leading-none font-bold tracking-[-0.03em] text-textPrimary tabular-nums">
                  {ligne.grand}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-bold text-textPrimary">{ligne.titre}</span>
                  {ligne.detail && <span className="text-[13px] leading-snug text-textDim">{ligne.detail}</span>}
                </span>
                <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-textDim transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-5 hidden text-[13px] leading-relaxed text-textDim lg:block">
        Au naturel, ce que tu as. Encadré, ce qui est sorti et t’attend. Teintées, tes idées. Assombries, tes envies. En gris,
        ce qui n’est pas encore sorti.
        <span className="hidden [@media(hover:none)]:inline"> Appui sur une jaquette pour la retourner.</span>
      </p>
    </section>
  )
}
