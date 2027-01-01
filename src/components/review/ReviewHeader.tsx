import Button from '../Button'
import PageHeader from '../PageHeader'
import { useLanguage } from '../../language/languageContext'
import ReviewFocus from './ReviewFocus'

export type ReviewHeading = { title: string; backTo?: string | undefined }

type Props = ReviewHeading & { onEnd?: (() => void) | undefined }

// Com `onEnd`, há uma sessão em andamento. A barra fica presa no topo, porque os cartões longos rolam a tela
export default function ReviewHeader({ title, backTo, onEnd }: Props) {
  const { t } = useLanguage()
  return (
    <>
      {onEnd === undefined ? (
        <PageHeader backTo={backTo}>{title}</PageHeader>
      ) : (
        <div data-session-bar className="sticky top-0 z-10 -mx-4 bg-fundo px-4 py-2 sm:-mx-6 sm:px-6">
          <PageHeader
            compact
            backTo={backTo}
            action={
              <Button variant="outline" className="shrink-0 whitespace-nowrap text-sm max-[359px]:px-2" onClick={onEnd}>
                {t.sessions.endSession}
              </Button>
            }
          >
            {title}
          </PageHeader>
        </div>
      )}
      <ReviewFocus />
    </>
  )
}
