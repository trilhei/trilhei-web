import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../../language/languageContext'
import PageHeader from '../PageHeader'
import ExerciseStudy from './ExerciseStudy'
import ReviewFocus from './ReviewFocus'

type Props = { storage: Storage; hidden: string[] }

export default function DailyBlanks({ storage, hidden }: Props) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [number, setNumber] = useState(0)

  return (
    <>
      <PageHeader>{t.review.dailyBlanks}</PageHeader>
      <ReviewFocus />
      <ExerciseStudy
        key={number}
        storage={storage}
        topic={null}
        hidden={hidden}
        onNew={() => setNumber(number + 1)}
        onEnd={() => navigate('/')}
      />
    </>
  )
}
