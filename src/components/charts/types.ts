export interface ChartSlice {
  name: string
  value: number
  color?: string
}

export interface ChartSeriesConfig {
  key: string
  label: string
  color?: string
}

export interface ChartPeriodRange {
  fromDate?: string
  toDate?: string
  label?: string
}