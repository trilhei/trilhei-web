import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../../language/languageContext'
import ExerciseStudy from './ExerciseStudy'

type Props = { storage: Storage; hidden: string[] }

export default function DailyBlanks({ storage, hidden }: Props) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [number, setNumber] = useState(0)

  return (
    <ExerciseStudy
      key={number}
      heading={{ title: t.review.dailyBlanks }}
      storage={storage}
      topic={null}
      hidden={hidden}
      onNew={() => setNumber(number + 1)}
      onEnd={() => navigate('/')}
    />
  )
}
