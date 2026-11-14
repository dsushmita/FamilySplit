import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import "./index.css";
import App from './App'


// In React development mode, if your application uses <StrictMode>, 
// React deliberately runs an extra effect setup and cleanup cycle to help detect bugs. 
// In React development mode, if your application uses <StrictMode>, 
// React deliberately runs an extra effect setup and cleanup cycle to help detect bugs.

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
