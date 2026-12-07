import { BarChart3, Building2, Columns3, ShieldCheck, Tags } from 'lucide-react'

export const statusStyles = {
  Live: 'bg-emerald-50 text-emerald-700',
  'Coming soon': 'bg-slate-100 text-slate-600',
}

export const projects = [
  {
    name: 'Spend',
    icon: BarChart3,
    status: 'Live',
    path: '/spend',
    description: 'See where the money goes: spend by month, supplier and category.',
  },
  {
    name: 'Data Quality Checker',
    icon: ShieldCheck,
    status: 'Live',
    path: '/data-quality',
    description: 'Find blanks, duplicates and wrong totals in purchase files.',
  },
  {
    name: 'Column Mapper',
    icon: Columns3,
    status: 'Coming soon',
    description: 'Match messy column names like "Qty" to standard fields.',
  },
  {
    name: 'Supplier Name Matching',
    icon: Building2,
    status: 'Coming soon',
    description: 'Merge different spellings of the same supplier into one.',
  },
  {
    name: 'Product Categories',
    icon: Tags,
    status: 'Coming soon',
    description: 'Sort product descriptions into the right category.',
  },
]
