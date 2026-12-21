import { useApp } from '../../app/context'
import { ds } from '../../domain/dates'
import { FN, KG } from '../../domain/format'

/** Запись веса: id документа = дата, повтор за день перезаписывает */
export function useAddWeight() {
  const { store, data, toast, now } = useApp()
  return (kgText: string, waistText: string, date: string): boolean => {
    const kg = FN(kgText)
    const waist = FN(waistText)
    if (kg < 30 || kg > 350) {
      toast('Проверьте вес: нужно число в килограммах.')
      return false
    }
    if (date > ds(now)) {
      toast('Дата не может быть в будущем.')
      return false
    }
    const o = data.weights.find((x) => x.id === date)
    store.put('weights', date, { kg, waist: waist || o?.waist || 0 })
    toast('Вес записан: ' + KG(kg))
    return true
  }
}
