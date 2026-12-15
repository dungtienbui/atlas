import type { AnchorHTMLAttributes } from 'react'
import { isPlainLeftClick, useNavigate } from './navigation'

type AppLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }

/** In-app link: a plain left click navigates without reloading the page. */
export function AppLink({ href, onClick, ...props }: AppLinkProps) {
  const navigate = useNavigate()
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented || !isPlainLeftClick(event) || props.target) return
        event.preventDefault()
        navigate(href)
      }}
    />
  )
}
