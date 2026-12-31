import { useLanguage } from '../language/languageContext'
import StartFailure from './StartFailure'

// No lugar de uma tela sob demanda que não chegou
export default function PageFailure() {
  return <StartFailure language={useLanguage().language} />
}
