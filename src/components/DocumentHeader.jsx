import './DocumentHeader.css'

export const DocumentHeader = ({ title, intro }) => (
  <header className='glory-document-header'>
    <div className='glory-document-shell'>
      <h1>{title}</h1>
      <p>{intro}</p>
    </div>
  </header>
)
