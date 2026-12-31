import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import BarraDoApp from '../components/BarraDoApp'
import Title from '../components/Title'
import CargaDosCartoes from '../components/review/CargaDosCartoes'
import Catalogo from '../components/review/Catalogo'
import EstudoDoAssunto from '../components/review/EstudoDoAssunto'
import RevisaoDoDia from '../components/review/RevisaoDoDia'
import { REVISAO_DO_DIA, TODOS_OS_ASSUNTOS } from '../components/review/rotulos'
import { loadReadyCards } from '../cards/catalog'
import { loadPreferences, loadReviews, savePreferences } from '../cards/storage'
import { conceptById, pathAddress, conceptAddress, pathOfConcept, pathById } from '../cards/paths'
import { useCards } from '../cards/useCards'
import { useNow } from '../hooks/useNow'
import { localDay } from '../lib/dates'

const CATALOGO = '/review'

export default function ReviewPage({ storage = window.localStorage, load = loadReadyCards }) {
  const { assunto } = useParams()
  const [choice] = useSearchParams()
  const { key: visita } = useLocation()
  const navigate = useNavigate()
  const today = localDay(useNow())
  const { cartoes, failed, retry } = useCards(load, storage)
  const [preferencias, setPreferencias] = useState(() => loadPreferences(storage))
  const { escondidos } = preferencias

  function mudarPreferencias(mudanca) {
    const newItems = { ...preferencias, ...mudanca }
    setPreferencias(newItems)
    savePreferences(storage, newItems)
  }

  function esconder() {
    mudarPreferencias({ escondidos: [...escondidos, assunto] })
    navigate(CATALOGO)
  }

  function study() {
    if (assunto === REVISAO_DO_DIA) {
      return (
        <RevisaoDoDia storage={storage} cartoes={cartoes} preferencias={preferencias} onMudar={mudarPreferencias} />
      )
    }
    const todos = assunto === TODOS_OS_ASSUNTOS
    const concept = conceptById(choice.get('concept'))
    const doAssunto = concept?.assunto === assunto ? concept : undefined
    const path = pathById(choice.get('path'))
    // Esconder organiza o catálogo. Quem chega pela trilha escolheu estudar este conceito
    const escondido = escondidos.includes(assunto)
    const liberado = !escondido || (doAssunto !== undefined && path !== undefined)
    const existe = todos || (liberado && cartoes.some((cartao) => cartao.assunto === assunto))
    // Um assunto escondido só abre por uma trilha, então a base dele leva à trilha em que está
    const enderecoDaBase = (base) =>
      conceptAddress(base, (path ?? (escondidos.includes(base.assunto) ? pathOfConcept(base) : undefined))?.id)
    if (!existe) return <Navigate to={CATALOGO} replace />
    return (
      <EstudoDoAssunto
        key={visita}
        storage={storage}
        cartoes={cartoes}
        assunto={todos ? null : assunto}
        temaInicial={doAssunto?.tema}
        voltarPara={path === undefined ? CATALOGO : pathAddress(path)}
        preferencias={
          escondido ? { ...preferencias, escondidos: escondidos.filter((id) => id !== assunto) } : preferencias
        }
        today={today}
        enderecoDaBase={enderecoDaBase}
        onMudar={mudarPreferencias}
        onEsconder={escondido ? undefined : esconder}
      />
    )
  }

  function catalogo() {
    return (
      <>
        <BarraDoApp />
        <Title>Review cards</Title>
        {cartoes === null ? (
          <CargaDosCartoes failed={failed} onTentarDeNovo={retry} />
        ) : (
          <Catalogo
            cartoes={cartoes}
            revisoes={loadReviews(storage)}
            escondidos={escondidos}
            today={today}
            onMostrar={(id) => mudarPreferencias({ escondidos: escondidos.filter((other) => other !== id) })}
          />
        )}
      </>
    )
  }

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        {assunto !== undefined && cartoes !== null ? study() : catalogo()}
      </div>
    </div>
  )
}
