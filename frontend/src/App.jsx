import { useState } from 'react'
import ReadmeGenerator from './pages/ReadmeGnererator'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <ReadmeGenerator />
    </>
  )
}

export default App
