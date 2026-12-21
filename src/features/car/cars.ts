/** Каталог машин из content/cars.json */
import cars from '../../content/cars.json'
import { D, days } from '../../domain/dates'

export interface Trim {
  name: string
  spec: string
  price: number
}
export interface CarModel {
  id: string
  name: string
  body: string
  source: string
  trims: Trim[]
}

export const CARS: CarModel[] = cars.models
export const CARS_CHECKED: string = cars.checked
export const CARS_REGION: string = cars.region
export const LGOT = cars.lgot
export const PRICE_STALE_DAYS = 60

export const carById = (id: string): CarModel => CARS.find((x) => x.id === id) ?? CARS[0]!

/** Цены старше 60 дней: пометка «проверьте цену» */
export const pricesStale = (now: Date): boolean => days(D(CARS_CHECKED), now) > PRICE_STALE_DAYS
