import { useEffect } from 'react'

function setMeta(name, content) {
  let el = document.head.querySelector(`meta[name="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute('name', name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

/** Sets the document title and meta description for the current page. */
export function useSeo(title, description) {
  useEffect(() => {
    if (title) document.title = title
    if (description) setMeta('description', description)
  }, [title, description])
}
