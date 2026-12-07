import { BrowserRouter, Route, Routes } from 'react-router'
import Home from './pages/Home.jsx'
import SpendDashboard from './pages/SpendDashboard.jsx'
import Suppliers from './pages/Suppliers.jsx'
import Categories from './pages/Categories.jsx'
import DataDictionary from './pages/DataDictionary.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/spend" element={<SpendDashboard />} />
        <Route path="/spend/suppliers" element={<Suppliers />} />
        <Route path="/spend/categories" element={<Categories />} />
        <Route path="/spend/data-dictionary" element={<DataDictionary />} />
      </Routes>
    </BrowserRouter>
  )
}
