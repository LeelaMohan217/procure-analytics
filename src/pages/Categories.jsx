import SpendTablePage, { countColumn } from '../components/SpendTablePage.jsx'

const middleColumns = [countColumn('suppliers', 'Suppliers')]

export default function Categories() {
  return (
    <SpendTablePage
      title="Categories"
      description="Every product and service category EPA bought in FY2025, with spend, share and how many suppliers sold it."
      endpoint="/api/categories"
      nameKey="category"
      nameLabel="Category"
      noun={['category', 'categories']}
      middleColumns={middleColumns}
      filter={{ key: 'supplier', label: 'Supplier', optionsKey: 'suppliers' }}
    />
  )
}
