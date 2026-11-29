import { useRef, type ReactNode } from 'react'
import { UNSAFE_PortalProvider } from 'react-aria'

/**
 * Renders React Aria popovers (the date picker) inside a Headless UI dialog panel. Outside the
 * panel Headless UI makes them inert and treats a click on them as a click outside the dialog.
 */
export function PortalHost({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null)
  return (
    <UNSAFE_PortalProvider getContainer={() => containerRef.current}>
      {children}
      {/* `contents`: no box, so spacing utilities of the panel ignore it. */}
      <div ref={containerRef} className="contents" />
    </UNSAFE_PortalProvider>
  )
}
