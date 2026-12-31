import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import SortableItem from './SortableItem'
import { idDaSecao } from './arraste'
import { FOLHA } from './folha'

function marcaDe(id, alvo) {
  if (alvo?.beforeId === id) return 'before'
  return alvo?.beforeId === null && alvo.afterId === id ? 'depois' : null
}

export default function SecaoDoDia({ section, titulo, resumo = null, convite, tasks, alvo, renderTask, children }) {
  const vazia = tasks.length === 0
  const { setNodeRef } = useDroppable({ id: idDaSecao(section), data: { section, vazia } })

  return (
    <section ref={setNodeRef} aria-labelledby={section} className="space-y-2">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h2 id={section} className="text-lg font-semibold">
          {titulo}
        </h2>
        {resumo && <p className="text-sm text-tinta-fraca">{resumo}</p>}
      </div>
      {vazia ? (
        convite && (
          <p
            className={`rounded-2xl border-2 border-dashed px-4 py-4 text-sm ${
              alvo ? 'border-destaque bg-cartao text-tinta' : 'border-apagado text-tinta-fraca'
            }`}
          >
            {convite}
          </p>
        )
      ) : (
        <SortableContext id={section} items={tasks.map(({ id }) => id)} strategy={verticalListSortingStrategy}>
          <ul className={`${FOLHA} px-1 py-1 ${alvo ? 'outline outline-2 outline-tinta' : ''}`}>
            {tasks.map((task) => (
              <SortableItem
                key={task.id}
                id={task.id}
                label={task.title}
                marca={marcaDe(task.id, alvo)}
                arraste="comCopia"
              >
                {renderTask(task)}
              </SortableItem>
            ))}
          </ul>
        </SortableContext>
      )}
      {children}
    </section>
  )
}
