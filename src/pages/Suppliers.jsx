import SpendTablePage from '../components/SpendTablePage.jsx'

export default function Suppliers() {
  return (
    <SpendTablePage
      title="Suppliers"
      description="Every supplier EPA paid in FY2025, with their spend, share and orders."
      endpoint="/api/suppliers"
      nameKey="supplier"
      nameLabel="Supplier"
      noun={['supplier', 'suppliers']}
      filter={{ key: 'category', label: 'Category', optionsKey: 'categories' }}
    />
  )
}
