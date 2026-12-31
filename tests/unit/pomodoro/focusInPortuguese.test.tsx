import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { REVIEW } from '@/focuses/reviewFocus'
import { fakeAlerts } from '../../helpers/fakeAlerts'
import { readSaved } from '../../helpers/readSaved'
import { renderApp } from '../../helpers/renderApp'

const MIN = 60_000
const alerts = fakeAlerts()
const open = (path: string) => renderApp(path, { alerts, language: 'pt' })
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const timer = () => within(screen.getByRole('region', { name: 'Timer de foco' }))
const panel = () => within(screen.getByRole('complementary', { name: 'Em andamento' }))

describe('foco em português', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    alerts.notify.mockClear()
    vi.setSystemTime(new Date(2026, 11, 23, 9, 0))
    localStorage.clear()
    localStorage.setItem(
      'tasks',
      JSON.stringify([
        {
          id: 'a',
          title: 'Relatório',
          pomodorosEstimated: 1,
          subtasks: [
            { id: '1', title: 'Rascunho' },
            { id: '2', title: 'Envio' },
          ],
        },
      ]),
    )
  })
  afterEach(() => vi.useRealTimers())

  it('o timer da tarefa mostra cada situação do foco e da pausa', () => {
    open('/task/a')
    expect(timer().getByText('Hora de focar')).toBeInTheDocument()
    expect(timer().getByText('0 de 1 pomodoro')).toBeInTheDocument()
    expect(timer().getByText('Agora: Rascunho')).toBeInTheDocument()
    expect(timer().getByText('Deixe o celular longe')).toBeInTheDocument()
    expect(timer().getByRole('group', { name: 'Minutos de foco' })).toBeInTheDocument()
    expect(timer().getByRole('radio', { name: '25 minutos' })).toBeChecked()
    click('Começar')
    expect(timer().getByText('Em foco')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(MIN))
    click('Pausar')
    expect(timer().getByText('Foco pausado')).toBeInTheDocument()
    click('Continuar')
    click('Reiniciar')
    click('Pular para a pausa')
    expect(timer().getByText('Hora da pausa curta')).toBeInTheDocument()
    expect(timer().getByText('Alongue-se ou caminhe um pouco. Deixe as redes para depois.')).toBeInTheDocument()
    click('Voltar ao foco')
    expect(timer().getByText('Hora de focar')).toBeInTheDocument()
  })

  it('o ruído de fundo tem as quatro opções', () => {
    open('/task/a')
    const noise = within(screen.getByRole('group', { name: 'Ruído de fundo' }))
    expect(noise.getAllByRole('radio').map((el) => el.closest('label')!.textContent)).toEqual([
      'Desligado',
      'Rosa',
      'Branco',
      'Marrom',
    ])
    fireEvent.click(noise.getByRole('radio', { name: 'Rosa' }))
    expect(noise.getByRole('slider', { name: 'Volume' })).toBeInTheDocument()
  })

  it('os pomodoros estimados têm nome e plural certos', () => {
    open('/task/a')
    const estimate = within(screen.getByRole('group', { name: 'Pomodoros estimados' }))
    expect(estimate.getByRole('img', { name: '0 de 1 foco concluído' })).toBeInTheDocument()
    click('Aumentar pomodoros estimados')
    expect(estimate.getByRole('img', { name: '0 de 2 focos concluídos' })).toBeInTheDocument()
    expect(timer().getByText('0 de 2 pomodoros')).toBeInTheDocument()
    click('Diminuir pomodoros estimados')
    expect(estimate.getByRole('status')).toHaveTextContent('1')
  })

  it('o painel mostra a etapa atual e conclui a tarefa', async () => {
    const { router } = open('/task/a')
    click('Começar')
    await act(() => router.navigate('/'))
    expect(panel().getByText('Foco agora')).toBeInTheDocument()
    expect(panel().getByText('Etapa 1 de 2')).toBeInTheDocument()
    fireEvent.click(panel().getByRole('button', { name: 'Concluir etapa' }))
    fireEvent.click(panel().getByRole('button', { name: 'Concluir etapa' }))
    expect(panel().getByText('Etapas concluídas')).toBeInTheDocument()
    fireEvent.click(panel().getByRole('button', { name: 'Pausar' }))
    expect(panel().getByText('Foco pausado')).toBeInTheDocument()
    fireEvent.click(panel().getByRole('button', { name: 'Concluir tarefa' }))
    expect(screen.queryByRole('complementary')).toBeNull()
  })

  it('a tarefa concluída explica como voltar a usar o timer', () => {
    localStorage.setItem('tasks', JSON.stringify([{ id: 'a', title: 'Relatório', completed: true }]))
    open('/task/a')
    expect(timer().getByText('Tarefa concluída. Reabra na lista para usar o timer.')).toBeInTheDocument()
  })

  it('o foco da revisão nunca mostra o título gravado: painel, aba, aviso e resumo saem em português', async () => {
    const { router } = open('/review/redes')
    fireEvent.click(await screen.findByRole('button', { name: 'Focar por 25 min' }))
    expect(timer().getByText('Em foco')).toBeInTheDocument()
    await act(() => router.navigate('/'))
    expect(panel().getByRole('heading', { name: 'Revisão' })).toBeInTheDocument()
    expect(screen.getByRole('complementary')).not.toHaveTextContent(REVIEW.title)
    expect(document.title).toBe('25:00 · Foco')
    expect(panel().getByRole('button', { name: 'Encerrar foco' })).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(25 * MIN + 1_000))
    expect(panel().getByText('Pausa curta')).toBeInTheDocument()
    expect(panel().getByRole('button', { name: 'Encerrar pausa' })).toBeInTheDocument()
    expect(screen.getByRole('complementary')).not.toHaveTextContent(REVIEW.title)
    expect(alerts.notify).toHaveBeenCalledExactlyOnceWith(
      {
        title: 'Foco concluído!',
        body: 'Hora da pausa curta: 5 minutos. Alongue-se ou caminhe um pouco. Deixe as redes para depois.',
      },
      expect.any(Number),
    )
    expect(readSaved('focusSessions')).toMatchObject([{ taskId: 'review', title: 'Review' }])
    await act(() => router.navigate('/summary'))
    const done = screen.getByRole('list', { name: 'O que você fez' })
    expect(done).toHaveTextContent('Revisão1 foco feito25 min')
    expect(done).not.toHaveTextContent(REVIEW.title)
  })
})
